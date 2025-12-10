const WeeklyLog = require('../models/WeeklyLog');
const Notification = require('../models/Notification');

exports.createWeeklyLog = async (req, res) => {
  try {
    const { groupId, weekNumber, description, accomplishments, challenges, nextSteps } = req.body;

    if (!groupId || !weekNumber || !description || !accomplishments) {
      return res.status(400).json({ message: 'Required fields are missing' });
    }

    const newLog = new WeeklyLog({
      groupId,
      weekNumber,
      description,
      accomplishments,
      challenges,
      nextSteps,
      createdBy: { userId: req.userId, role: req.userRole },
    });

    await newLog.save();

    res.status(201).json({
      message: 'Weekly log created successfully',
      log: newLog,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.addFeedback = async (req, res) => {
  try {
    const { logId } = req.params;
    const { message } = req.body;
    const supervisorId = req.userId;

    if (!message) {
      return res.status(400).json({ message: 'Feedback message is required' });
    }

    const log = await WeeklyLog.findByIdAndUpdate(
      logId,
      {
        feedback: {
          supervisorId,
          message,
          createdAt: new Date(),
        },
      },
      { new: true }
    ).populate('groupId');

    if (!log) {
      return res.status(404).json({ message: 'Weekly log not found' });
    }

    // Trigger notification to students
    const group = await require('../models/Group').findById(log.groupId);
    if (group) {
      for (const studentId of group.students) {
        const notification = new Notification({
          userId: studentId,
          message: `Your supervisor added feedback to week ${log.weekNumber}`,
          type: 'feedback_added',
          relatedGroupId: group._id,
        });
        await notification.save();
      }
    }

    res.json({
      message: 'Feedback added successfully',
      log,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getWeeklyLogs = async (req, res) => {
  try {
    const { groupId } = req.params;

    const logs = await WeeklyLog.find({ groupId })
      .populate('feedback.supervisorId', 'name email')
      .sort({ weekNumber: 1 });

    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
