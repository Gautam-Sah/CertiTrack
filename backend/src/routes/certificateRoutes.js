// ============================================
// CertiTrack - Certificate Routes
// ============================================
const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  uploadCertificate, getCertificates, getCertificate,
  updateCertificate, deleteCertificate, updateCertificateStatus, verifyCertificate,
} = require('../controllers/certificateController');

router.use(protect); // All certificate routes require auth

router.route('/')
  .get(getCertificates)
  .post(authorize('student'), upload.fields([
    { name: 'certificateFile', maxCount: 1 },
    { name: 'acknowledgementFile', maxCount: 1 },
  ]), [
    body('studentName').trim().notEmpty().withMessage('Student name is required'),
    body('usn').trim().notEmpty().withMessage('USN is required'),
    body('department').notEmpty().withMessage('Department is required'),
    body('semester').isInt({ min: 1, max: 8 }).withMessage('Valid semester required'),
    body('certificateName').trim().notEmpty().withMessage('Certificate name is required'),
    body('certificateType').notEmpty().withMessage('Certificate type is required'),
    body('issueDate').isISO8601().withMessage('Valid issue date is required'),
    body('proofOfCertificateType').isIn(['qr_attached', 'link', 'no_online_proof']).withMessage('Proof of certificate is required'),
    body('issuedBy').trim().notEmpty().withMessage('Issuing organization is required'),
  ], validate, uploadCertificate);

router.route('/:id')
  .get(getCertificate)
  .put(authorize('student', 'admin'), upload.single('certificateFile'), updateCertificate)
  .delete(authorize('student', 'admin'), deleteCertificate);

router.patch('/:id/status', authorize('faculty', 'admin'), [
  body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected'),
], validate, updateCertificateStatus);

router.post('/:id/verify', authorize('faculty', 'admin'), verifyCertificate);

module.exports = router;
