// ============================================
// CertiTrack - User Routes
// ============================================
const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const {
  getUsers, getUser, createUser, updateUser, deleteUser, resetPassword,
} = require('../controllers/userController');

router.use(protect, authorize('admin'));

router.route('/')
  .get(getUsers)
  .post([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Min 6 chars'),
    body('role').isIn(['student', 'faculty', 'admin']).withMessage('Invalid role'),
  ], validate, createUser);

router.route('/:id').get(getUser).put(updateUser).delete(deleteUser);
router.put('/:id/reset-password', [
  body('newPassword').isLength({ min: 6 }).withMessage('Min 6 chars'),
], validate, resetPassword);

module.exports = router;
