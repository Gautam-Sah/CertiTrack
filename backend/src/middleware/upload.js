// ============================================
// CertiTrack - File Upload Middleware (Multer)
// ============================================
const multer = require('multer');
const path = require('path');
const { ApiError } = require('./errorHandler');

// Use memory storage for S3 uploads
const storage = multer.memoryStorage();

// File filter - allow PDF, JPG, JPEG, PNG only
const fileFilter = (req, file, cb) => {
  const allowedTypes = /pdf|jpg|jpeg|png/;
  const extname = allowedTypes.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(
      new ApiError(400, 'Only PDF, JPG, JPEG, and PNG files are allowed'),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
});

module.exports = upload;
