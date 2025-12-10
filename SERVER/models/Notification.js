const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: [
        'proposal_approved', 'proposal_rejected', 'defense_scheduled', 'feedback_added', 'proposal_submitted', 'changes_requested', 'binding_success',
        'group_updated', 'schedule_created', 'schedule_extended', 'schedule_approved', 'schedule_rejected', 'supervisor_assigned', 'supervisor_removed', 'supervisor_changed'
      ],
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    relatedGroupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      default: null,
    },
    actionUrl: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Notification', notificationSchema);
