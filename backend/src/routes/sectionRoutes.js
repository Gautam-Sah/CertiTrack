// CertiTrack - Section Routes
const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const { getSections, getSection, createSection, updateSection, deleteSection } = require('../controllers/sectionController');

router.get('/', getSections);
router.get('/:id', protect, getSection);
router.post('/', protect, authorize('admin'), createSection);
router.put('/:id', protect, authorize('admin'), updateSection);
router.delete('/:id', protect, authorize('admin'), deleteSection);

module.exports = router;
