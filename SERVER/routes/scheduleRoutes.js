const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');
const multer = require('multer');

const fs = require('fs');
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, uploadDir);
	},
	filename: function (req, file, cb) {
		const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
		cb(null, unique + '-' + file.originalname.replace(/\s+/g, '_'));
	},
});
const upload = multer({ storage });
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/create', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.createSchedule);
// Specific routes first (before generic :id routes)
router.get('/group/:groupId', authMiddleware, scheduleController.getSchedulesByGroup);
router.get('/next-stage/:groupId', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.getNextStage);
router.get('/', authMiddleware, scheduleController.getAllSchedules);
// Generic :id routes after specific routes
router.post('/:id/assignment', authMiddleware, roleMiddleware(['Coordinator']), upload.single('file'), scheduleController.uploadAssignment);
router.post('/:id/submit', authMiddleware, upload.single('file'), scheduleController.submitSubmission);
router.delete('/:id/submission', authMiddleware, scheduleController.deleteSubmission);
// Download a specific submission (Coordinator only)
router.get('/:id/submission/:submissionId/download', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.downloadSubmission);
router.patch('/:id/extend', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.extendSchedule);
router.patch('/:id/approve', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.approveSchedule);
router.patch('/:id/reject', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.rejectSchedule);
router.delete('/clear', authMiddleware, roleMiddleware(['Coordinator']), scheduleController.clearAllSchedules);

module.exports = router;
