const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

router.post('/create', authMiddleware, groupController.createGroup);
router.get('/', authMiddleware, groupController.getAllGroups);
router.get('/my-groups', authMiddleware, groupController.getUserGroups);
router.get('/pending', authMiddleware, roleMiddleware(['Coordinator']), groupController.getPendingProposals);
router.get('/pending-defenses', authMiddleware, roleMiddleware(['Coordinator']), groupController.getPendingDefenses);
router.get('/board', authMiddleware, roleMiddleware(['BoardMember']), groupController.getGroupsForBoard);
router.get('/external', authMiddleware, roleMiddleware(['External']), groupController.getGroupsForExternal);

// --- NEW ROUTE: Place this BEFORE /:groupId to ensure it matches correctly ---
router.get('/:groupId/submissions', authMiddleware, groupController.getGroupSubmissions);
// -----------------------------------------------------------------------------

router.get('/:groupId', authMiddleware, groupController.getGroupById);
router.get('/:groupId/registration-form', authMiddleware, roleMiddleware(['Coordinator']), groupController.downloadRegistrationForm);
router.patch('/:groupId/status', authMiddleware, roleMiddleware(['Coordinator']), groupController.updateGroupStatus);
router.patch('/:groupId/supervisor', authMiddleware, roleMiddleware(['Coordinator']), groupController.changeSupervisor);
router.patch('/:groupId', authMiddleware, groupController.updateRejectedGroup);
router.delete('/:groupId', authMiddleware, roleMiddleware(['Coordinator']), groupController.deleteGroup);
router.post('/bind-students', authMiddleware, roleMiddleware(['Student']), groupController.bindStudents);

module.exports = router;