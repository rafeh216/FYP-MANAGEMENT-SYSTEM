const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/create', authMiddleware, roleMiddleware(['Coordinator']), userController.createUser);
router.get('/', authMiddleware, roleMiddleware(['Coordinator']), userController.getAllUsers);
router.get('/available-supervisors', authMiddleware, userController.getAvailableSupervisors);
router.get('/:userId', authMiddleware, userController.getUserById);
router.delete('/:userId', authMiddleware, roleMiddleware(['Coordinator']), userController.deleteUser);

module.exports = router;
