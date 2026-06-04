// ============================================
// CertiTrack - Certificate Controller
// ============================================
const Certificate = require('../models/Certificate');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const { uploadToS3, deleteFromS3 } = require('../services/s3Service');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('./notificationController');
const { extractCertificateProof } = require('../services/verificationService');

/**
 * @desc    Upload a certificate
 * @route   POST /api/certificates
 * @access  Private (Student)
 */
const uploadCertificate = asyncHandler(async (req, res) => {
  const certificateFile = req.files?.certificateFile?.[0];
  const acknowledgementFile = req.files?.acknowledgementFile?.[0];

  if (!certificateFile) {
    throw new ApiError(400, 'Please upload a certificate file');
  }

  // Upload file to S3
  const { fileUrl, fileKey } = await uploadToS3(certificateFile, 'certificates');

  let acknowledgementFileUrl;
  let acknowledgementFileKey;
  let acknowledgementFileType;
  let acknowledgementFileSize;
  if (acknowledgementFile) {
    const acknowledgement = await uploadToS3(acknowledgementFile, 'certificate-acknowledgements');
    acknowledgementFileUrl = acknowledgement.fileUrl;
    acknowledgementFileKey = acknowledgement.fileKey;
    acknowledgementFileType = acknowledgementFile.originalname
      .split('.')
      .pop()
      .toLowerCase();
    acknowledgementFileSize = acknowledgementFile.size;
  }

  // Upload preview image if provided
  let previewImageUrl = '';
  let previewImageKey = '';
  if (req.files && req.files.previewImage) {
    const preview = await uploadToS3(
      req.files.previewImage[0],
      'certificate-previews'
    );
    previewImageUrl = preview.fileUrl;
    previewImageKey = preview.fileKey;
  }

  const ext = certificateFile.originalname.split('.').pop().toLowerCase();

  const certificate = await Certificate.create({
    uploadedBy: req.user._id,
    studentName: req.body.studentName,
    usn: req.body.usn,
    department: req.body.department,
    section: req.body.section,
    semester: req.body.semester,
    courseName: req.body.courseName,
    certificateName: req.body.certificateName,
    certificateType: req.body.certificateType,
    issueDate: req.body.issueDate,
    proofOfCertificateType: req.body.proofOfCertificateType,
    proofOfCertificateLink: req.body.proofOfCertificateLink,
    issuedBy: req.body.issuedBy,
    description: req.body.description,
    fileUrl,
    fileKey,
    fileType: ext,
    fileSize: certificateFile.size,
    previewImageUrl,
    previewImageKey,
    ...(acknowledgementFileUrl ? { acknowledgementFileUrl } : {}),
    ...(acknowledgementFileKey ? { acknowledgementFileKey } : {}),
    ...(acknowledgementFileType ? { acknowledgementFileType } : {}),
    ...(acknowledgementFileSize ? { acknowledgementFileSize } : {}),
    status: 'pending',
  });

  await logActivity({
    userId: req.user._id,
    action: 'CERTIFICATE_UPLOAD',
    description: `Certificate uploaded: ${certificate.certificateName}`,
    targetModel: 'Certificate',
    targetId: certificate._id,
    ipAddress: req.ip,
  });

  const populated = await Certificate.findById(certificate._id)
    .populate('department', 'name code')
    .populate('section', 'name')
    .populate('uploadedBy', 'name email');

  res.status(201).json({
    success: true,
    message: 'Certificate uploaded successfully',
    data: { certificate: populated },
  });
});

/**
 * @desc    Get all certificates with filtering, pagination, sorting
 * @route   GET /api/certificates
 * @access  Private
 */
const getCertificates = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sort = '-createdAt',
    department,
    section,
    certificateType,
    semester,
    status,
    search,
    studentName,
    courseName,
    startDate,
    endDate,
  } = req.query;

  const query = {};

  // Students can only see their own certificates
  if (req.user.role === 'student') {
    query.uploadedBy = req.user._id;
  }

  // Apply filters
  if (department) query.department = department;
  if (section) query.section = section;
  if (certificateType) query.certificateType = certificateType;
  if (semester) query.semester = Number(semester);
  if (status) query.status = status;
  if (studentName) {
    query.studentName = { $regex: studentName, $options: 'i' };
  }
  if (courseName) {
    query.courseName = { $regex: courseName, $options: 'i' };
  }

  // Date range filter
  if (startDate || endDate) {
    query.issueDate = {};
    if (startDate) query.issueDate.$gte = new Date(startDate);
    if (endDate) query.issueDate.$lte = new Date(endDate);
  }

  // Text search
  if (search) {
    query.$text = { $search: search };
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const certificates = await Certificate.find(query)
    .populate('department', 'name code')
    .populate('section', 'name')
    .populate('uploadedBy', 'name email usn')
    .populate('reviewedBy', 'name')
    .sort(sort)
    .skip(skip)
    .limit(limitNum);

  const total = await Certificate.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      certificates,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

/**
 * @desc    Get single certificate
 * @route   GET /api/certificates/:id
 * @access  Private
 */
const getCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id)
    .populate('department', 'name code')
    .populate('section', 'name')
    .populate('uploadedBy', 'name email usn')
    .populate('reviewedBy', 'name email');

  if (!certificate) {
    throw new ApiError(404, 'Certificate not found');
  }

  // Students can only view their own certificates
  if (
    req.user.role === 'student' &&
    certificate.uploadedBy._id.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'Not authorized to view this certificate');
  }

  res.status(200).json({
    success: true,
    data: { certificate },
  });
});

/**
 * @desc    Update certificate
 * @route   PUT /api/certificates/:id
 * @access  Private (Owner/Admin)
 */
const updateCertificate = asyncHandler(async (req, res) => {
  let certificate = await Certificate.findById(req.params.id);

  if (!certificate) {
    throw new ApiError(404, 'Certificate not found');
  }

  // Only owner or admin can update
  if (
    req.user.role === 'student' &&
    certificate.uploadedBy.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'Not authorized to update this certificate');
  }

  // If a new file is uploaded, replace the old one
  if (req.file) {
    // Delete old file from S3
    await deleteFromS3(certificate.fileKey);

    // Upload new file
    const { fileUrl, fileKey } = await uploadToS3(req.file, 'certificates');
    const ext = req.file.originalname.split('.').pop().toLowerCase();
    req.body.fileUrl = fileUrl;
    req.body.fileKey = fileKey;
    req.body.fileType = ext;
    req.body.fileSize = req.file.size;
  }

  // Reset status to pending when student edits
  if (req.user.role === 'student') {
    req.body.status = 'pending';
    req.body.reviewedBy = undefined;
    req.body.reviewedAt = undefined;
    req.body.reviewNote = undefined;
  }

  certificate = await Certificate.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('department', 'name code')
    .populate('section', 'name')
    .populate('uploadedBy', 'name email');

  await logActivity({
    userId: req.user._id,
    action: 'CERTIFICATE_UPDATE',
    description: `Certificate updated: ${certificate.certificateName}`,
    targetModel: 'Certificate',
    targetId: certificate._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    success: true,
    message: 'Certificate updated successfully',
    data: { certificate },
  });
});

/**
 * @desc    Delete certificate
 * @route   DELETE /api/certificates/:id
 * @access  Private (Owner/Admin)
 */
const deleteCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id);

  if (!certificate) {
    throw new ApiError(404, 'Certificate not found');
  }

  // Only owner or admin can delete
  if (
    req.user.role === 'student' &&
    certificate.uploadedBy.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, 'Not authorized to delete this certificate');
  }

  // Delete file from S3
  await deleteFromS3(certificate.fileKey);
  if (certificate.previewImageKey) {
    await deleteFromS3(certificate.previewImageKey);
  }
  if (certificate.acknowledgementFileKey) {
    await deleteFromS3(certificate.acknowledgementFileKey);
  }

  await Certificate.findByIdAndDelete(req.params.id);

  await logActivity({
    userId: req.user._id,
    action: 'CERTIFICATE_DELETE',
    description: `Certificate deleted: ${certificate.certificateName}`,
    targetModel: 'Certificate',
    targetId: certificate._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    success: true,
    message: 'Certificate deleted successfully',
  });
});

/**
 * @desc    Update certificate status (Approve/Reject)
 * @route   PATCH /api/certificates/:id/status
 * @access  Private (Faculty/Admin)
 */
const updateCertificateStatus = asyncHandler(async (req, res) => {
  const { status, reviewNote } = req.body;
  const trimmedReviewNote = reviewNote?.trim();

  if (!['approved', 'rejected'].includes(status)) {
    throw new ApiError(400, 'Status must be either approved or rejected');
  }

  const certificate = await Certificate.findByIdAndUpdate(
    req.params.id,
    {
      status,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
      reviewNote: trimmedReviewNote,
    },
    { new: true, runValidators: true }
  )
    .populate('department', 'name code')
    .populate('section', 'name')
    .populate('uploadedBy', 'name email')
    .populate('reviewedBy', 'name email');

  if (!certificate) {
    throw new ApiError(404, 'Certificate not found');
  }

  const action =
    status === 'approved' ? 'CERTIFICATE_APPROVE' : 'CERTIFICATE_REJECT';

  const notificationType =
    status === 'approved' ? 'certificate_approved' : 'certificate_rejected';
  const notificationTitle =
    status === 'approved' ? 'Certificate approved' : 'Certificate rejected';
  const notificationMessage =
    status === 'approved'
      ? `Your certificate "${certificate.certificateName}" has been approved.${trimmedReviewNote ? ` Note: ${trimmedReviewNote}` : ''}`
      : `Your certificate "${certificate.certificateName}" has been rejected.${trimmedReviewNote ? ` Note: ${trimmedReviewNote}` : ''}`;

  await createNotification({
    user: certificate.uploadedBy._id,
    type: notificationType,
    title: notificationTitle,
    message: notificationMessage,
    certificate: certificate._id,
  });

  await logActivity({
    userId: req.user._id,
    action,
    description: `Certificate ${status}: ${certificate.certificateName}`,
    targetModel: 'Certificate',
    targetId: certificate._id,
    ipAddress: req.ip,
  });

  res.status(200).json({
    success: true,
    message: `Certificate ${status} successfully`,
    data: { certificate },
  });
});

/**
 * @desc    Manually verify certificate proof
 * @route   POST /api/certificates/:id/verify
 * @access  Private (Faculty/Admin)
 */
const verifyCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findById(req.params.id);

  if (!certificate) {
    throw new ApiError(404, 'Certificate not found');
  }

  const result = await extractCertificateProof(certificate);
  certificate.verificationStatus = result.status;
  certificate.verificationScore = result.score;
  certificate.verificationMethod = certificate.proofOfCertificateType;
  certificate.verificationSummary = result.summary;
  certificate.verificationNotes = result.notes;
  certificate.verifiedAt = new Date();
  certificate.matchedFields = result.matchedFields;
  certificate.mismatchedFields = result.mismatchedFields;
  await certificate.save();

  res.status(200).json({
    success: true,
    message: 'Certificate verification completed',
    data: {
      certificate,
      verification: result,
    },
  });
});

module.exports = {
  uploadCertificate,
  getCertificates,
  getCertificate,
  updateCertificate,
  deleteCertificate,
  updateCertificateStatus,
  verifyCertificate,
};
