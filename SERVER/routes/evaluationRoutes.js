const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/', authMiddleware, roleMiddleware(['BoardMember','External']), evaluationController.createEvaluation);
router.get('/group/:groupId', authMiddleware, evaluationController.getEvaluationsByGroup);
router.get('/scores/:groupId', authMiddleware, evaluationController.getGroupScores);

module.exports = router;
