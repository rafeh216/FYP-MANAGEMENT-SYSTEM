const Schedule = require('../models/Schedule');
const Group = require('../models/Group');
const Notification = require('../models/Notification');
const Evaluation = require('../models/Evaluation');
const fs = require('fs');
const path = require('path');

exports.createSchedule = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can schedule' });
    }

    const { groupId, date, time, venue, boardMembers, stage } = req.body;

    if (!groupId || !date || !time || !stage) {
      return res.status(400).json({ message: 'Required fields are missing' });
    }

    const group = await Group.findById(groupId).populate('schedules');
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const stageProgression = ['Defense', 'Interim1', 'Interim2', 'FinalViva'];

    if (!stageProgression.includes(stage)) {
      return res.status(400).json({ message: 'Invalid stage' });
    }

    // --- Validation Rules ---

    // Rule 1: Defense (Requires Approved Proposal)
    if (stage === 'Defense') {
      if (group.status !== 'Approved') {
        return res.status(400).json({ message: 'Proposal must be approved before scheduling Defense' });
      }
      const lastDefense = group.schedules
        .filter(s => s.stage === 'Defense')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

      if (lastDefense && lastDefense.status === 'Approved') {
        return res.status(400).json({ message: 'Defense already approved; cannot schedule another defense' });
      }
    }
    // Rule 2: Interim1 (Requires Defense Approved)
    else if (stage === 'Interim1') {
      const defenseSchedule = group.schedules.find(s => s.stage === 'Defense');
      if (!defenseSchedule) {
        return res.status(400).json({ message: 'Defense must be scheduled before Interim 1' });
      }
      if (defenseSchedule.status !== 'Approved') {
        return res.status(400).json({ message: 'Defense must be approved before scheduling Interim 1' });
      }
      if (group.schedules.find(s => s.stage === 'Interim1')) {
        return res.status(400).json({ message: 'Interim 1 already scheduled for this group' });
      }
    }
    // Rule 3: Interim2 (Requires Interim 1 Time Passed - NO APPROVAL CHECK)
    else if (stage === 'Interim2') {
      const interim1Schedule = group.schedules.find(s => s.stage === 'Interim1');
      if (!interim1Schedule) {
        return res.status(400).json({ message: 'Interim 1 must be scheduled before Interim 2' });
      }

      // Check if Interim1 time has passed
      const now = new Date();
      const interim1Date = new Date(interim1Schedule.date);
      if (interim1Schedule.time) {
        const parts = interim1Schedule.time.split(':').map(p => parseInt(p, 10));
        if (!isNaN(parts[0])) interim1Date.setHours(parts[0]);
        if (!isNaN(parts[1])) interim1Date.setMinutes(parts[1]);
        if (parts[2] && !isNaN(parts[2])) interim1Date.setSeconds(parts[2]);
      }

      if (now < interim1Date) {
        return res.status(400).json({ message: `Cannot schedule Interim 2 until Interim 1 time (${interim1Schedule.date.toDateString()} ${interim1Schedule.time}) has passed.` });
      }

      if (group.schedules.find(s => s.stage === 'Interim2')) {
        return res.status(400).json({ message: 'Interim 2 already scheduled for this group' });
      }
    }
    // Rule 4: FinalViva (Requires Interim 2 Time Passed - NO APPROVAL CHECK)
    else if (stage === 'FinalViva') {
      const interim2Schedule = group.schedules.find(s => s.stage === 'Interim2');
      if (!interim2Schedule) {
        return res.status(400).json({ message: 'Interim 2 must be scheduled before Final Viva' });
      }

      // Check if Interim2 time has passed
      const now = new Date();
      const interim2Date = new Date(interim2Schedule.date);
      if (interim2Schedule.time) {
        const parts = interim2Schedule.time.split(':').map(p => parseInt(p, 10));
        if (!isNaN(parts[0])) interim2Date.setHours(parts[0]);
        if (!isNaN(parts[1])) interim2Date.setMinutes(parts[1]);
        if (parts[2] && !isNaN(parts[2])) interim2Date.setSeconds(parts[2]);
      }

      if (now < interim2Date) {
        return res.status(400).json({ message: `Cannot schedule Final Viva until Interim 2 time (${interim2Schedule.date.toDateString()} ${interim2Schedule.time}) has passed.` });
      }

      if (group.schedules.find(s => s.stage === 'FinalViva')) {
        return res.status(400).json({ message: 'Final Viva already scheduled for this group' });
      }
    }

    const newSchedule = new Schedule({ groupId, stage, date, time, venue, boardMembers });
    await newSchedule.save();

    await Group.findByIdAndUpdate(groupId, {
      $push: { schedules: newSchedule._id },
      currentStage: stage
    });

    const updatedGroup = await Group.findById(groupId).populate('students');
    if (updatedGroup) {
      for (const student of updatedGroup.students) {
        const notification = new Notification({
          userId: student._id,
          message: `${stage} scheduled for ${date} at ${time}`,
          type: 'schedule_created',
          relatedGroupId: updatedGroup._id,
        });
        await notification.save();
      }
    }

    res.status(201).json({ message: 'Schedule created successfully', schedule: newSchedule });
  } catch (error) {
    console.error('Error in createSchedule:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getSchedulesByGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    let schedules = await Schedule.find({ groupId })
      .populate('boardMembers', 'name email');

    schedules = await Promise.all(
      schedules.map(async (schedule) => {
        // compute deadline from date + time
        const deadline = new Date(schedule.date);
        if (schedule.time) {
          const parts = schedule.time.split(':').map(p => parseInt(p, 10));
          if (!isNaN(parts[0])) deadline.setHours(parts[0]);
          if (!isNaN(parts[1])) deadline.setMinutes(parts[1]);
          if (parts[2] && !isNaN(parts[2])) deadline.setSeconds(parts[2]);
        }

        const now = new Date();

        // If requester is a BoardMember and the deadline hasn't passed, lock submissions
        if (req.userRole === 'BoardMember' && now < deadline) {
          schedule.submissions = [];
          schedule.lockedUntil = deadline;
          return schedule;
        }

        if (schedule.submissions && schedule.submissions.length > 0) {
          const User = require('../models/User');
          for (const sub of schedule.submissions) {
            if (sub.uploader && typeof sub.uploader === 'object' && !sub.uploader.name) {
              const user = await User.findById(sub.uploader).select('name email');
              if (user) sub.uploader = user;
            } else if (sub.uploader && typeof sub.uploader === 'string') {
              const user = await User.findById(sub.uploader).select('name email');
              if (user) sub.uploader = user;
            }
          }
        }
        return schedule;
      })
    );

    res.json(schedules);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAllSchedules = async (req, res) => {
  try {
    let schedules = await Schedule.find({})
      .populate('groupId', 'title')
      .populate('boardMembers', 'name email')
      .sort({ date: 1 });

    schedules = await Promise.all(
      schedules.map(async (schedule) => {
        if (schedule.submissions && schedule.submissions.length > 0) {
          const User = require('../models/User');
          for (const sub of schedule.submissions) {
            if (sub.uploader && typeof sub.uploader === 'object' && !sub.uploader.name) {
              const user = await User.findById(sub.uploader).select('name email');
              if (user) sub.uploader = user;
            } else if (sub.uploader && typeof sub.uploader === 'string') {
              const user = await User.findById(sub.uploader).select('name email');
              if (user) sub.uploader = user;
            }
          }
        }
        return schedule;
      })
    );

    res.json(schedules);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.uploadAssignment = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') return res.status(403).json({ message: 'Only Coordinator can upload assignment' });
    const { id } = req.params;
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const schedule = await Schedule.findById(id);
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    const fileUrl = `/uploads/${req.file.filename}`;
    schedule.assignment = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      uploader: req.userId,
      uploadedAt: new Date(),
      url: fileUrl,
    };
    await schedule.save();

    res.json({ message: 'Assignment uploaded', assignment: schedule.assignment });
  } catch (error) {
    console.error('Error uploading assignment:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.submitSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const schedule = await Schedule.findById(id).populate('groupId');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    const members = (schedule.groupId.students || []).map(s => s.toString());
    if (!members.includes(req.userId)) return res.status(403).json({ message: 'You are not a member of this group' });

    const deadline = new Date(schedule.date);
    if (schedule.time) {
      const parts = schedule.time.split(':').map(p => parseInt(p, 10));
      if (!isNaN(parts[0])) deadline.setHours(parts[0]);
      if (!isNaN(parts[1])) deadline.setMinutes(parts[1]);
      if (parts[2] && !isNaN(parts[2])) deadline.setSeconds(parts[2]);
    }

    const now = new Date();
    if (now > deadline) return res.status(400).json({ message: 'Deadline has passed' });

    const existingByUser = schedule.submissions?.find(s => s.uploader && s.uploader.toString() === req.userId);
    if (existingByUser) return res.status(400).json({ message: 'You have already submitted. Delete your submission first to re-submit.' });

    const existingByGroup = schedule.submissions?.find(s => s.uploader && members.includes(s.uploader.toString()));
    if (existingByGroup) {
      return res.status(400).json({ message: 'Your group has already submitted this assignment. Only the uploader can delete and re-submit.' });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const submission = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      uploader: req.userId,
      uploadedAt: new Date(),
      url: fileUrl,
    };

    schedule.submissions = schedule.submissions || [];
    schedule.submissions.push(submission);
    await schedule.save();

    res.status(201).json({ message: 'Submission uploaded', submission });
  } catch (error) {
    console.error('Error submitting file:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const schedule = await Schedule.findById(id).populate('groupId');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    const members = (schedule.groupId.students || []).map(s => s.toString());
    if (!members.includes(req.userId)) return res.status(403).json({ message: 'You are not a member of this group' });

    const deadline = new Date(schedule.date);
    if (schedule.time) {
      const parts = schedule.time.split(':').map(p => parseInt(p, 10));
      if (!isNaN(parts[0])) deadline.setHours(parts[0]);
      if (!isNaN(parts[1])) deadline.setMinutes(parts[1]);
    }
    const now = new Date();
    if (now > deadline) return res.status(400).json({ message: 'Deadline has passed; cannot delete submission' });

    const idx = (schedule.submissions || []).findIndex(s => s.uploader && s.uploader.toString() === req.userId);
    if (idx === -1) return res.status(404).json({ message: 'Submission not found' });

    const [removed] = schedule.submissions.splice(idx, 1);
    await schedule.save();

    try {
      const filePath = path.join(process.cwd(), 'uploads', removed.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {
      console.warn('Failed to remove submission file from disk', e.message);
    }

    res.json({ message: 'Submission deleted' });
  } catch (error) {
    console.error('Error deleting submission:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.extendSchedule = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') return res.status(403).json({ message: 'Only Coordinator can extend schedules' });
    const { id } = req.params;
    const { date, time } = req.body;

    if (!date && !time) {
      return res.status(400).json({ message: 'Either date or time must be provided for extension' });
    }

    const schedule = await Schedule.findById(id).populate('groupId');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    const oldDate = schedule.date;
    const oldTime = schedule.time;

    if (date) schedule.date = date;
    if (time) schedule.time = time;
    await schedule.save();

    const group = await Group.findById(schedule.groupId._id).populate('students');
    if (group && group.students) {
      for (const student of group.students) {
        const notification = new Notification({
          userId: student._id,
          message: `${schedule.stage} schedule has been extended to ${date || oldDate} at ${time || oldTime}.`,
          type: 'schedule_extended',
          relatedGroupId: group._id,
        });
        await notification.save();
      }
    }

    res.json({ message: 'Schedule extended successfully', schedule });
  } catch (error) {
    console.error('Error extending schedule:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.clearAllSchedules = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can clear schedules' });
    }
    const schedules = await Schedule.find({});
    const scheduleIds = schedules.map(s => s._id);
    const evalResult = await Evaluation.deleteMany({ scheduleId: { $in: scheduleIds } });
    const delResult = await Schedule.deleteMany({});
    await Group.updateMany({}, { $set: { schedules: [] } });
    res.json({ message: 'All schedules cleared', deletedSchedules: delResult.deletedCount, deletedEvaluations: evalResult.deletedCount });
  } catch (error) {
    console.error('Error clearing schedules:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.downloadSubmission = async (req, res) => {
  try {
    const { id: scheduleId, submissionId } = req.params;
    const schedule = await Schedule.findById(scheduleId).populate('groupId');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    const submission = (schedule.submissions || []).find(s => s._id.toString() === submissionId);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    const filePath = path.join(process.cwd(), 'uploads', submission.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found on disk' });

    const downloadName = submission.originalName || submission.filename;
    return res.download(filePath, downloadName);
  } catch (error) {
    console.error('Error downloading submission:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.approveSchedule = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') return res.status(403).json({ message: 'Only Coordinator can approve schedules' });
    const { id } = req.params;
    const schedule = await Schedule.findById(id).populate('groupId');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    schedule.status = 'Approved';
    await schedule.save();

    if (schedule.stage === 'Defense') {
      await Group.findByIdAndUpdate(schedule.groupId._id, {
        status: 'DefenseApproved',
        currentStage: 'Defense'
      });
    }

    if (schedule.groupId && schedule.groupId.students) {
      const group = await Group.findById(schedule.groupId._id).populate('students');
      for (const student of group.students) {
        const notification = new Notification({
          userId: student._id,
          message: `${schedule.stage} on ${new Date(schedule.date).toLocaleDateString()} at ${schedule.time} has been approved by Coordinator.`,
          type: 'schedule_approved',
          relatedGroupId: group._id,
        });
        await notification.save();
      }
    }

    res.json({ message: 'Schedule approved', schedule });
  } catch (error) {
    console.error('Error approving schedule:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.rejectSchedule = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') return res.status(403).json({ message: 'Only Coordinator can reject schedules' });
    const { id } = req.params;
    const schedule = await Schedule.findById(id).populate('groupId');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    schedule.status = 'Rejected';
    await schedule.save();

    if (schedule.stage === 'Defense') {
      await Group.findByIdAndUpdate(schedule.groupId._id, {
        status: 'DefenseRejected',
        currentStage: 'Registration'
      });
    }

    if (schedule.groupId && schedule.groupId.students) {
      const group = await Group.findById(schedule.groupId._id).populate('students');
      for (const student of group.students) {
        let message = `${schedule.stage} on ${new Date(schedule.date).toLocaleDateString()} at ${schedule.time} has been rejected by Coordinator.`;
        if (schedule.stage === 'Defense') {
          message += ' You must resubmit your proposal.';
        }
        const notification = new Notification({
          userId: student._id,
          message,
          type: 'schedule_rejected',
          relatedGroupId: group._id,
        });
        await notification.save();
      }
    }

    res.json({ message: 'Schedule rejected', schedule });
  } catch (error) {
    console.error('Error rejecting schedule:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getNextStage = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can view next stage' });
    }

    const { groupId } = req.params;
    const group = await Group.findById(groupId).populate('schedules');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    let nextStage = null;
    let canSchedule = false;
    let reason = '';

    // Helper to check if time has passed
    const hasTimePassed = (sched) => {
      if (!sched) return false;
      const now = new Date();
      const d = new Date(sched.date);
      if (sched.time) {
        const parts = sched.time.split(':').map(p => parseInt(p, 10));
        if (!isNaN(parts[0])) d.setHours(parts[0]);
        if (!isNaN(parts[1])) d.setMinutes(parts[1]);
        if (parts[2] && !isNaN(parts[2])) d.setSeconds(parts[2]);
      }
      return now > d;
    };

    if (group.status !== 'Approved' && group.status !== 'DefenseApproved') {
      if (group.status === 'Pending' || group.status === 'Rejected') {
        nextStage = 'Defense';
        canSchedule = group.status === 'Approved';
        reason = canSchedule ? 'Ready to schedule' : 'Proposal must be approved first';
      } else {
        reason = 'Invalid group status';
      }
    } else {
      // 1. Defense Logic
      const defenseSchedule = group.schedules.find(s => s.stage === 'Defense');

      if (!defenseSchedule) {
        nextStage = 'Defense';
        canSchedule = group.status === 'Approved';
        reason = canSchedule ? 'Ready to schedule Defense' : 'Proposal must be approved first';
      } else if (group.status === 'DefenseApproved' && defenseSchedule.status === 'Approved') {

        // 2. Interim 1 Logic (Still depends on Defense Approval)
        const interim1Schedule = group.schedules.find(s => s.stage === 'Interim1');

        if (!interim1Schedule) {
          nextStage = 'Interim1';
          canSchedule = true;
          reason = 'Ready to schedule Interim 1';
        } else {
          // 3. Interim 2 Logic (Depends ONLY on Interim 1 TIME PASSED)
          const interim2Schedule = group.schedules.find(s => s.stage === 'Interim2');
          const interim1Passed = hasTimePassed(interim1Schedule);

          if (!interim2Schedule) {
            nextStage = 'Interim2';
            if (interim1Passed) {
              canSchedule = true;
              reason = 'Ready to schedule Interim 2';
            } else {
              canSchedule = false;
              reason = `Cannot schedule Interim 2 until Interim 1 time (${interim1Schedule.date.toDateString()}) has passed.`;
            }
          } else {
            // 4. Final Viva Logic (Depends ONLY on Interim 2 TIME PASSED)
            const finalVivaSchedule = group.schedules.find(s => s.stage === 'FinalViva');
            const interim2Passed = hasTimePassed(interim2Schedule);

            if (!finalVivaSchedule) {
              nextStage = 'FinalViva';
              if (interim2Passed) {
                canSchedule = true;
                reason = 'Ready to schedule Final Viva';
              } else {
                canSchedule = false;
                reason = `Cannot schedule Final Viva until Interim 2 time (${interim2Schedule.date.toDateString()}) has passed.`;
              }
            } else {
              nextStage = null;
              canSchedule = false;
              reason = 'All stages scheduled';
            }
          }
        }
      } else if (group.status === 'DefenseRejected') {
        nextStage = 'Defense';
        canSchedule = false;
        reason = 'Group must resubmit proposal after Defense rejection';
      } else {
        nextStage = 'Defense';
        canSchedule = group.status === 'Approved';
        reason = 'Waiting for proposal approval';
      }
    }

    res.json({
      nextStage,
      canSchedule,
      reason,
      groupStatus: group.status,
      currentStage: group.currentStage,
    });
  } catch (error) {
    console.error('Error getting next stage:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};