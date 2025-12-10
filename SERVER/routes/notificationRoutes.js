const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const { authMiddleware } = require("../middleware/auth");

// Get all notifications
router.get("/", authMiddleware, notificationController.getNotifications);

// Get unread count
router.get(
  "/unread-count",
  authMiddleware,
  notificationController.getUnreadCount
);

// --- NEW ROUTE: Mark All Read ---
// This MUST be placed BEFORE the '/:notificationId/read' route
router.patch(
  "/notifications/mark-all-read",
  authMiddleware,
  notificationController.markAllAsRead
);

// Mark single notification as read
router.patch(
  "/:notificationId/read",
  authMiddleware,
  notificationController.markAsRead
);

// Delete notification
router.delete(
  "/:notificationId",
  authMiddleware,
  notificationController.deleteNotification
);

module.exports = router;
