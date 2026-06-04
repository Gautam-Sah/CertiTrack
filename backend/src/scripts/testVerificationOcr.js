// Manual OCR/QR diagnostic for the certificate verification flow.
const path = require('path');
const puppeteer = require('puppeteer');
const Tesseract = require('tesseract.js');
const jsQR = require('jsqr');
const sharp = require('sharp');

const VIEWPORT = {
  width: 1920,
  height: 1080,
  deviceScaleFactor: 1,
};

const DEFAULT_SAMPLE = path.resolve(
  __dirname,
  '../../../samples/HCI_result_adityakamath.pdf'
);

const QR_RESIZE_WIDTHS = [900, 1400, 2200, 3200];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const toFileUrl = (filePath) => `file:///${filePath.replace(/\\/g, '/')}`;

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s/-]/g, '')
    .trim();

const launchBrowser = () =>
  puppeteer.launch({
    headless: false,
    defaultViewport: VIEWPORT,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-infobars',
      '--force-device-scale-factor=1',
      '--start-maximized',
      `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
    ],
  });

const findPdfViewerFrame = (page) =>
  page
    .frames()
    .find((frame) => frame.url().startsWith('chrome-extension://') && frame.url().includes('/index.html'));

const findEmbeddedPdfFrame = (page) =>
  page
    .frames()
    .find((frame) => frame !== page.mainFrame() && !frame.url().startsWith('chrome-extension://') && frame.url());

const configurePdfViewer = async (page) => {
  const viewerFrame = findPdfViewerFrame(page);
  if (!viewerFrame) return;

  await viewerFrame.evaluate(() => {
    const viewer = document.querySelector('pdf-viewer');
    const viewerRoot = viewer?.shadowRoot;
    const toolbar = viewerRoot?.querySelector('viewer-toolbar');
    const toolbarRoot = toolbar?.shadowRoot;
    const sidenavToggle = toolbarRoot?.querySelector('#sidenavToggle');
    const fitButton = toolbarRoot?.querySelector('#fit');

    if (sidenavToggle?.getAttribute('aria-expanded') === 'true') {
      sidenavToggle.click();
    }

    if (fitButton) {
      fitButton.click();
    }
  });
  await sleep(750);
};

const scrollPdfViewer = async (page, ratio) => {
  const pdfFrame = findEmbeddedPdfFrame(page);
  if (!pdfFrame) return false;

  await pdfFrame.evaluate((scrollRatio) => {
    const scrollTarget = document.scrollingElement || document.documentElement;
    const maxScroll = Math.max(0, scrollTarget.scrollHeight - window.innerHeight);
    window.scrollTo(0, maxScroll * scrollRatio);
  }, ratio);
  await sleep(750);
  return true;
};

const capturePdfViews = async (page) => {
  const captures = [];

  captures.push({
    label: 'top-view',
    buffer: await page.screenshot({ fullPage: false, type: 'png' }),
  });

  if (await scrollPdfViewer(page, 1)) {
    captures.push({
      label: 'bottom-verification-band',
      buffer: await page.screenshot({ fullPage: false, type: 'png' }),
    });
  }

  if (await scrollPdfViewer(page, 0.55)) {
    captures.push({
      label: 'middle-view',
      buffer: await page.screenshot({ fullPage: false, type: 'png' }),
    });
  }

  return captures;
};

const detectQrFromBuffer = async (buffer) => {
  const base = sharp(buffer).ensureAlpha();
  const metadata = await base.metadata();
  if (!metadata.width || !metadata.height) return '';

  const crops = [
    {
      left: Math.round(metadata.width * 0.35),
      top: Math.round(metadata.height * 0.78),
      width: Math.round(metadata.width * 0.3),
      height: Math.round(metadata.height * 0.22),
    },
    {
      left: Math.round(metadata.width * 0.45),
      top: Math.round(metadata.height * 0.78),
      width: Math.round(metadata.width * 0.2),
      height: Math.round(metadata.height * 0.22),
    },
    {
      left: Math.round(metadata.width * 0.2),
      top: Math.round(metadata.height * 0.68),
      width: Math.round(metadata.width * 0.6),
      height: Math.round(metadata.height * 0.32),
    },
    {
      left: 0,
      top: Math.round(metadata.height * 0.55),
      width: metadata.width,
      height: Math.round(metadata.height * 0.45),
    },
    { left: 0, top: 0, width: metadata.width, height: metadata.height },
  ];

  for (const crop of crops) {
    const left = Math.max(0, crop.left);
    const top = Math.max(0, crop.top);
    const width = Math.min(metadata.width - left, crop.width);
    const height = Math.min(metadata.height - top, crop.height);
    if (width <= 0 || height <= 0) continue;

    for (const resizeWidth of QR_RESIZE_WIDTHS) {
      const { data, info } = await base
        .clone()
        .extract({ left, top, width, height })
        .normalise()
        .resize({ width: resizeWidth, withoutEnlargement: false })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      if (info.channels !== 4) continue;

      const qr = jsQR(new Uint8ClampedArray(data), info.width, info.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (qr?.data) return qr.data;
    }
  }

  return '';
};

const ocrCapture = async ({ label, buffer }) => {
  const { data } = await Tesseract.recognize(buffer, 'eng', {
    logger: () => {},
  });

  return {
    label,
    text: data.text.trim(),
  };
};

const main = async () => {
  const samplePath = path.resolve(process.argv[2] || DEFAULT_SAMPLE);
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);
    await page.goto(`${toFileUrl(samplePath)}#zoom=page-fit`, {
      waitUntil: 'networkidle2',
      timeout: 60000,
    });
    await sleep(1000);
    await configurePdfViewer(page);

    const captures = await capturePdfViews(page);
    const qrCode = await captures.reduce(async (pendingQr, capture) => {
      const existingQr = await pendingQr;
      if (existingQr) return existingQr;
      return detectQrFromBuffer(capture.buffer);
    }, Promise.resolve(''));

    const ocrResults = [];
    for (const capture of captures) {
      ocrResults.push(await ocrCapture(capture));
    }

    const combinedOcrText = ocrResults.map((result) => result.text).join('\n');
    const normalizedOcr = normalizeText(combinedOcrText);
    const expectedPhrases = [
      'nptel',
      'aditya s kamath',
      'human computer interaction',
      'jan-apr 2026',
    ];
    const missingPhrases = expectedPhrases.filter(
      (phrase) => !normalizedOcr.includes(normalizeText(phrase))
    );

    console.log(`Sample: ${samplePath}`);
    console.log('Puppeteer headless: false');
    console.log(`Captured views: ${captures.map((capture) => capture.label).join(', ')}`);
    console.log(`QR: ${qrCode || 'NOT FOUND'}`);
    console.log('--- OCR TEXT START ---');
    for (const result of ocrResults) {
      console.log(`[${result.label}]`);
      console.log(result.text || '(empty)');
    }
    console.log('--- OCR TEXT END ---');

    if (!qrCode) {
      throw new Error('QR code was not decoded from the certificate.');
    }

    if (missingPhrases.length) {
      throw new Error(`OCR missed expected phrases: ${missingPhrases.join(', ')}`);
    }

    console.log('PASS: OCR found the expected certificate text and QR was decoded.');
  } finally {
    await browser.close().catch(() => {});
  }
};

main().catch((error) => {
  console.error(`FAIL: ${error.message}`);
  process.exit(1);
});
