// ============================================
// CertiTrack - Dashboard Routes
// ============================================
const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { getDashboardStats, getStudentStats } = require('../controllers/dashboardController');

router.use(protect);
router.get('/stats', authorize('admin', 'faculty'), getDashboardStats);
router.get('/student-stats', authorize('student'), getStudentStats);

module.exports = router;
