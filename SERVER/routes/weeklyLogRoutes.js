const express = require('express');
const router = express.Router();
const weeklyLogController = require('../controllers/weeklyLogController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Allow both Students and Supervisors to create weekly logs
router.post('/create', authMiddleware, roleMiddleware(['Student', 'Supervisor']), weeklyLogController.createWeeklyLog);
router.post('/:logId/feedback', authMiddleware, roleMiddleware(['Supervisor']), weeklyLogController.addFeedback);
router.get('/group/:groupId', authMiddleware, weeklyLogController.getWeeklyLogs);

module.exports = router;
