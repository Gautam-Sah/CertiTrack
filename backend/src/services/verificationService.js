// ============================================
// CertiTrack - Certificate Verification Service
// ============================================
const puppeteer = require('puppeteer');
const Tesseract = require('tesseract.js');
const jsQR = require('jsqr');
const sharp = require('sharp');
const fs = require('fs/promises');
const { fileURLToPath } = require('url');
const { PDFParse } = require('pdf-parse');
const { ApiError } = require('../middleware/errorHandler');

const BROWSER_VIEWPORT = {
  width: Number(process.env.PUPPETEER_VIEWPORT_WIDTH || 1920),
  height: Number(process.env.PUPPETEER_VIEWPORT_HEIGHT || 1080),
  deviceScaleFactor: 1,
};

const QR_RESIZE_WIDTHS = [900, 1400, 2200, 3200];
let browserPromise = null;

const FIELD_ALIASES = {
  studentName: ['student name', 'name'],
  certificateName: ['certificate name', 'course', 'title'],
  issuedBy: ['issued by', 'issuer', 'organization', 'institution'],
  issueDate: ['issue date', 'date'],
};

const FIELD_LABELS = {
  studentName: 'Student Name',
  certificateName: 'Certificate Name',
  issuedBy: 'Issued By',
  issueDate: 'Issue Date',
};

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s/-]/g, '')
    .trim();

const normalizeDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const launchBrowser = async () => {
  if (browserPromise) return browserPromise;

  const headless = process.env.PUPPETEER_HEADLESS === 'true';
  browserPromise = puppeteer.launch({
    headless,
    defaultViewport: BROWSER_VIEWPORT,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-infobars',
      '--force-device-scale-factor=1',
      '--start-maximized',
      `--window-size=${BROWSER_VIEWPORT.width},${BROWSER_VIEWPORT.height}`,
    ],
  });

  try {
    const browser = await browserPromise;
    browser.once('disconnected', () => {
      browserPromise = null;
    });
    return browser;
  } catch (error) {
    browserPromise = null;
    throw error;
  }
};

const isPdfSource = (url, fileType = '', contentType = '') => {
  if (fileType === 'pdf') return true;
  if (contentType.toLowerCase().includes('pdf')) return true;

  try {
    return new URL(url).pathname.toLowerCase().endsWith('.pdf');
  } catch {
    return String(url || '').toLowerCase().split(/[?#]/)[0].endsWith('.pdf');
  }
};

const buildBrowserUrl = (url, fileType = '') => {
  if (!isPdfSource(url, fileType) || String(url).includes('#')) return url;
  return `${url}#zoom=page-fit`;
};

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
  if (!viewerFrame) return false;

  try {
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
    return true;
  } catch {
    return false;
  }
};

const openPage = async (browser, url, fileType = '') => {
  const page = await browser.newPage();
  await page.setViewport(BROWSER_VIEWPORT);
  await page.goto(buildBrowserUrl(url, fileType), { waitUntil: 'domcontentloaded', timeout: 45000 });
  await sleep(250);
  await configurePdfViewer(page);
  return page;
};

const screenshotBuffer = async (page, fullPage = true) => {
  await sleep(150);
  return page.screenshot({ fullPage, type: 'png' });
};

const scrollPdfViewer = async (page, ratio = 1) => {
  const pdfFrame = findEmbeddedPdfFrame(page);
  if (!pdfFrame) return false;

  try {
    await pdfFrame.evaluate((scrollRatio) => {
      const scrollTarget = document.scrollingElement || document.documentElement;
      const maxScroll = Math.max(0, scrollTarget.scrollHeight - window.innerHeight);
      window.scrollTo(0, maxScroll * scrollRatio);
    }, ratio);
    await sleep(750);
    return true;
  } catch {
    return false;
  }
};

const capturePageBuffers = async (page) => {
  const isPdfViewer = Boolean(findPdfViewerFrame(page));
  const buffers = [await screenshotBuffer(page, !isPdfViewer)];

  if (isPdfViewer) {
    if (await scrollPdfViewer(page, 1)) {
      buffers.push(await screenshotBuffer(page, false));
    }
    if (await scrollPdfViewer(page, 0.55)) {
      buffers.push(await screenshotBuffer(page, false));
    }
  }

  return buffers;
};

const extractPageText = async (page) => {
  const bodyText = await page.evaluate(() => document.body.innerText || '');
  return normalizeText(bodyText);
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
    { left: 0, top: Math.round(metadata.height * 0.55), width: metadata.width, height: Math.round(metadata.height * 0.45) },
    { left: 0, top: 0, width: metadata.width, height: metadata.height },
    { left: 0, top: 0, width: Math.round(metadata.width * 0.65), height: Math.round(metadata.height * 0.65) },
    { left: Math.round(metadata.width * 0.55), top: 0, width: Math.round(metadata.width * 0.45), height: Math.round(metadata.height * 0.45) },
    { left: 0, top: Math.round(metadata.height * 0.45), width: Math.round(metadata.width * 0.45), height: Math.round(metadata.height * 0.55) },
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
      if (qr?.data) {
        return qr.data;
      }
    }
  }

  return '';
};

const detectQrFromBuffers = async (buffers) => {
  for (const buffer of buffers) {
    const qrCode = await detectQrFromBuffer(buffer);
    if (qrCode) return qrCode;
  }
  return '';
};

const ocrBuffer = async (buffer) => {
  const { data } = await Tesseract.recognize(buffer, 'eng', {
    logger: () => {},
  });
  return normalizeText(data.text);
};

const ocrBuffers = async (buffers) => {
  const texts = await Promise.all(buffers.map((buffer) => ocrBuffer(buffer)));
  return normalizeText(texts.join(' '));
};

const fetchFileBuffer = async (url) => {
  if (String(url).startsWith('file://')) {
    const buffer = await fs.readFile(fileURLToPath(url));
    return {
      buffer,
      contentType: isPdfSource(url) ? 'application/pdf' : '',
      finalUrl: url,
    };
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
  }
  return {
    buffer: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') || '',
    finalUrl: response.url || url,
  };
};

const extractPdfTextFromUrl = async (url, fileType = '') => {
  try {
    const { buffer, contentType, finalUrl } = await fetchFileBuffer(url);
    if (!isPdfSource(finalUrl, fileType, contentType)) return '';

    const parser = new PDFParse(new Uint8Array(buffer));
    const result = await parser.getText();
    return normalizeText(result.text);
  } catch {
    return '';
  }
};

const findLikelyProofDocumentLink = async (page) => {
  try {
    return page.evaluate(() => {
      const currentUrl = window.location.href;
      const links = [...document.querySelectorAll('a[href]')]
        .map((link) => ({
          href: new URL(link.getAttribute('href'), window.location.href).href,
          text: (link.textContent || '').toLowerCase(),
        }))
        .filter((link) => link.href && link.href !== currentUrl);

      const scoreLink = (link) => {
        let score = 0;
        if (/\.pdf([?#]|$)/i.test(link.href)) score += 5;
        if (/certificate|verify|verification|open|view|download/i.test(link.text)) score += 3;
        if (/certificate|verify|verification|pdf/i.test(link.href)) score += 2;
        return score;
      };

      const bestLink = links
        .map((link) => ({ ...link, score: scoreLink(link) }))
        .sort((a, b) => b.score - a.score)[0];

      return bestLink?.score > 0 ? bestLink.href : '';
    });
  } catch {
    return '';
  }
};

const openProofPage = async (browser, proofUrl) => {
  const proofPage = await openPage(browser, proofUrl);
  const proofDocumentLink = await findLikelyProofDocumentLink(proofPage);

  if (proofDocumentLink) {
    await proofPage.goto(buildBrowserUrl(proofDocumentLink), {
      waitUntil: 'networkidle2',
      timeout: 60000,
    });
    await sleep(1000);
    await configurePdfViewer(proofPage);
  }

  return proofPage;
};

const fieldConfidence = (text, value, aliases = []) => {
  const normalizedValue = normalizeText(value);
  if (!normalizedValue) return 0;

  if (text.includes(normalizedValue)) return 1;

  const words = normalizedValue.split(' ').filter(Boolean);
  if (!words.length) return 0;
  const hitCount = words.filter((word) => text.includes(word)).length;
  const wordScore = hitCount / words.length;

  if (wordScore >= 0.75) return wordScore;
  if (aliases.some((alias) => text.includes(normalizeText(alias))) && wordScore >= 0.5) {
    return Math.max(wordScore, 0.65);
  }

  return wordScore;
};

const dateConfidence = (text, value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 0;

  const year = String(date.getFullYear());
  const dateVariants = [
    normalizeDate(date),
    date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
    date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: '2-digit' }),
  ].map(normalizeText);
  const monthYearVariants = [
    date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
    date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' }),
  ].map(normalizeText);

  if (dateVariants.some((variant) => variant && text.includes(variant))) return 1;
  if (monthYearVariants.some((variant) => variant && text.includes(variant))) return 0.85;
  if (text.includes(year)) return 0.5;

  return 0;
};

const extractCertificateProof = async (certificate) => {
  if (certificate.proofOfCertificateType === 'no_online_proof') {
    return {
      status: 'needs_review',
      summary: 'No online proof provided by student.',
      notes: 'Manual review required because the certificate has no online proof.',
      score: 0,
      matchedFields: [],
      mismatchedFields: ['proof'],
    };
  }

  const browser = await launchBrowser();
  try {
    const certificatePage = await openPage(browser, certificate.fileUrl, certificate.fileType);
    const certificateBuffers = await capturePageBuffers(certificatePage);
    const certificatePdfText = await extractPdfTextFromUrl(certificate.fileUrl, certificate.fileType);
    const certificateOcrText = await ocrBuffers(certificateBuffers);
    const certificateText = normalizeText(
      `${await extractPageText(certificatePage)} ${certificatePdfText} ${certificateOcrText}`
    );

    let proofUrl = certificate.proofOfCertificateLink;
    if (certificate.proofOfCertificateType === 'qr_attached') {
      const qrCode = await detectQrFromBuffers(certificateBuffers);
      if (!qrCode) {
        return {
          status: 'inconclusive',
          summary: 'QR code could not be decoded from the certificate.',
          notes: 'No QR data was found on the certificate image.',
          score: 0,
          matchedFields: [],
          mismatchedFields: ['proof'],
        };
      }
      proofUrl = qrCode;
    }

    if (!proofUrl) {
      throw new ApiError(400, 'No proof URL available for verification');
    }

    const proofPage = await openProofPage(browser, proofUrl);
    const proofBuffers = await capturePageBuffers(proofPage);
    const proofPdfText = await extractPdfTextFromUrl(proofPage.url());
    const proofOcrText = await ocrBuffers(proofBuffers);
    const proofText = normalizeText(
      `${await extractPageText(proofPage)} ${proofPdfText} ${proofOcrText}`
    );

    const fields = {
      studentName: certificate.studentName,
      certificateName: certificate.certificateName,
      issuedBy: certificate.issuedBy,
      issueDate: certificate.issueDate,
    };

    const matchedFields = [];
    const mismatchedFields = [];
    let scoreTotal = 0;

    Object.entries(fields).forEach(([field, expectedValue]) => {
      const aliases = FIELD_ALIASES[field] || [FIELD_LABELS[field] || field];
      const fieldLabel = FIELD_LABELS[field] || field;
      let fieldScore = 0;

      if (field === 'issueDate') {
        const certDateScore = dateConfidence(certificateText, expectedValue);
        const proofDateScore = dateConfidence(proofText, expectedValue);
        fieldScore = (certDateScore + proofDateScore) / 2;
      } else {
        const certHit = fieldConfidence(certificateText, expectedValue, aliases);
        const proofHit = fieldConfidence(proofText, expectedValue, aliases);
        fieldScore = (certHit + proofHit) / 2;
      }

      const passed = fieldScore >= 0.65;
      scoreTotal += fieldScore;
      if (passed) matchedFields.push(fieldLabel);
      else mismatchedFields.push(fieldLabel);
    });

    const score = Math.round((scoreTotal / Object.keys(fields).length) * 100);
    const status =
      mismatchedFields.length === 0
        ? 'verified'
        : score >= 70
          ? 'mismatch'
          : 'inconclusive';
    const summary =
      status === 'verified'
        ? 'Proof content matched the uploaded certificate.'
        : status === 'mismatch'
          ? 'Proof source is accessible, but one or more fields do not match.'
          : 'The proof could not be confidently verified.';

    return {
      status,
      summary,
      notes:
        status === 'verified'
          ? 'All core identity fields matched.'
          : status === 'mismatch'
            ? 'Review the mismatched fields listed below.'
            : 'The proof was reachable, but OCR/field matching was not confident enough.',
      score,
      matchedFields,
      mismatchedFields,
    };
  } catch (error) {
    return {
      status: 'inconclusive',
      summary: 'Verification could not be completed.',
      notes: error.message || 'Unknown verification error.',
      score: 0,
      matchedFields: [],
      mismatchedFields: [],
    };
  } finally {
    await browser.close().catch(() => {});
  }
};

module.exports = {
  extractCertificateProof,
};
