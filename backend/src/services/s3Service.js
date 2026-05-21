// ============================================
// CertiTrack - S3 Service (Supabase S3 Compatible)
// ============================================
const {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { s3Client, BUCKET_NAME } = require('../config/s3');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

/**
 * Upload file to S3
 * @param {Object} file - Multer file object
 * @param {string} folder - S3 folder path
 * @returns {Object} - { fileUrl, fileKey }
 */
const uploadToS3 = async (file, folder = 'certificates') => {
  const ext = path.extname(file.originalname).toLowerCase();
  const fileKey = `${folder}/${uuidv4()}${ext}`;

  const params = {
    Bucket: BUCKET_NAME,
    Key: fileKey,
    Body: file.buffer,
    ContentType: file.mimetype,
  };

  await s3Client.send(new PutObjectCommand(params));

  let fileUrl = '';
  if (process.env.AWS_S3_CUSTOM_URL) {
    fileUrl = `${process.env.AWS_S3_CUSTOM_URL.replace(/\/$/, '')}/${fileKey}`;
  } else if (process.env.AWS_S3_ENDPOINT) {
    if (process.env.AWS_S3_ENDPOINT.includes('supabase.co')) {
      // Supabase public URL structure: https://<project-ref>.supabase.co/storage/v1/object/public/<bucket>/<fileKey>
      let projectUrl = process.env.AWS_S3_ENDPOINT.split('/storage/v1')[0];
      projectUrl = projectUrl.replace('.storage.', '.'); // Strip out .storage if present
      fileUrl = `${projectUrl}/storage/v1/object/public/${BUCKET_NAME}/${fileKey}`;
    } else {
      // Generic S3-compatible path-style URL
      fileUrl = `${process.env.AWS_S3_ENDPOINT.replace(/\/$/, '')}/${BUCKET_NAME}/${fileKey}`;
    }
  } else {
    // Standard AWS S3 URL
    fileUrl = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileKey}`;
  }

  return { fileUrl, fileKey };
};

/**
 * Delete file from S3
 * @param {string} fileKey - S3 file key
 */
const deleteFromS3 = async (fileKey) => {
  if (!fileKey) return;

  const params = {
    Bucket: BUCKET_NAME,
    Key: fileKey,
  };

  await s3Client.send(new DeleteObjectCommand(params));
};

/**
 * Generate presigned URL for temporary access
 * @param {string} fileKey - S3 file key
 * @param {number} expiresIn - URL expiry in seconds (default 1 hour)
 * @returns {string} - Presigned URL
 */
const getPresignedUrl = async (fileKey, expiresIn = 3600) => {
  const params = {
    Bucket: BUCKET_NAME,
    Key: fileKey,
  };

  const url = await getSignedUrl(s3Client, new GetObjectCommand(params), {
    expiresIn,
  });

  return url;
};

module.exports = { uploadToS3, deleteFromS3, getPresignedUrl };
