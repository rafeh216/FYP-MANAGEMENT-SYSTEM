const Group = require('../models/Group');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Schedule = require('../models/Schedule');
const Evaluation = require('../models/Evaluation');
const Counter = require('../models/Counter');
const fs = require('fs');
const path = require('path');

exports.createGroup = async (req, res) => {
  try {
    const { title, abstract, supervisorId, registrationForm } = req.body;
    const userId = req.userId;

    if (!title || !abstract || !supervisorId) {
      return res.status(400).json({ message: 'Title, abstract, and supervisor are required' });
    }

    // Check if supervisor exists and has less than 2 groups
    const supervisor = await User.findById(supervisorId);
    if (!supervisor || supervisor.role !== 'Supervisor') {
      return res.status(400).json({ message: 'Invalid supervisor' });
    }

    const supervisorGroupCount = await Group.countDocuments({
      supervisor: supervisorId,
      status: { $in: ['Pending', 'Approved', 'DefenseApproved', 'DefenseRejected'] },
    });

    if (supervisorGroupCount >= 2) {
      return res.status(400).json({ message: 'Supervisor has reached maximum groups limit' });
    }

    // Create new group
    // If the student has a bound partner, include them in the group and
    // ensure neither already has an active group.
    const currentUser = await User.findById(userId);
    let studentsArray = [userId];
    if (currentUser.partnerId) {
      // Prevent creating multiple groups for bonded students
      const partnerId = currentUser.partnerId.toString();
      const existingForEither = await Group.findOne({
        students: { $in: [userId, partnerId] },
        status: { $in: ['Pending', 'Approved', 'DefenseApproved', 'DefenseRejected'] },
      });
      if (existingForEither) {
        return res.status(400).json({ message: 'A group already exists for you or your partner' });
      }
      studentsArray = [userId, partnerId];
    } else {
      // If no partner, ensure current user doesn't already have an active group (excluding rejected)
      const existing = await Group.findOne({ students: userId, status: { $in: ['Pending', 'Approved', 'DefenseApproved', 'DefenseRejected'] } });
      if (existing) {
        return res.status(400).json({ message: 'You already have a registered group' });
      }
    }

    const newGroup = new Group({
      title,
      abstract,
      students: studentsArray,
      supervisor: supervisorId,
    });

    // Add registration form if provided
    if (registrationForm && registrationForm.url) {
      newGroup.registrationForm = {
        url: registrationForm.url,
        filename: registrationForm.filename,
        originalName: registrationForm.originalName,
        uploadedAt: new Date(),
      };
    }

    // Generate a public sequential but obfuscated ID for the group
    // Use a counter collection to get sequential numbers, then obfuscate
    // with a simple linear congruential transform and base36 encoding.
    let publicId;
    for (; ;) {
      const counter = await Counter.findOneAndUpdate(
        { name: 'group' },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      const seq = counter.seq || 0;

      // LCG-like obfuscation then base36
      const ob = ((seq * 1103515245 + 12345) >>> 0).toString(36).toUpperCase();
      const candidate = `G-${ob.padStart(6, '0')}`;

      // Ensure uniqueness (very unlikely to collide, but safe-guard)
      const exists = await Group.findOne({ publicId: candidate });
      if (!exists) { publicId = candidate; break; }
      // else loop to increment counter again
    }

    newGroup.publicId = publicId;

    await newGroup.save();

    // Trigger notification to coordinator
    const coordinator = await User.findOne({ role: 'Coordinator' });
    if (coordinator) {
      const notification = new Notification({
        userId: coordinator._id,
        message: `New proposal submitted: ${title}`,
        type: 'proposal_submitted',
        relatedGroupId: newGroup._id,
      });
      await notification.save();
    }

    // Notify students that proposal was submitted
    const populatedGroup = await newGroup.populate('students');
    for (const student of populatedGroup.students) {
      const notif = new Notification({
        userId: student._id,
        message: `Proposal "${title}" submitted by your group.`,
        type: 'proposal_submitted',
        relatedGroupId: newGroup._id,
      });
      await notif.save();
    }

    res.status(201).json({
      message: 'Group created successfully',
      group: newGroup,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAllGroups = async (req, res) => {
  try {
    // Coordinator and BoardMember can view all groups
    if (req.userRole !== 'Coordinator' && req.userRole !== 'BoardMember') {
      return res.status(403).json({ message: 'Only Coordinator and BoardMembers can view all groups' });
    }

    let query = {};

    // BoardMembers and External can only see groups that have reached Interim1 or later stage
    // (Defense stage should not be visible to them)
    if (req.userRole === 'BoardMember' || req.userRole === 'External') {
      const stageOrder = ['Defense', 'Interim1', 'Interim2', 'FinalViva'];
      // Allow groups in Interim1, Interim2, FinalViva stages
      query.currentStage = { $in: stageOrder.slice(1) }; // ['Interim1', 'Interim2', 'FinalViva']
    }

    const groups = await Group.find(query)
      .populate('students', 'name email bindingCode partnerId')
      .populate('supervisor', 'name email')
      .populate({
        path: 'schedules',
        populate: {
          path: 'submissions.uploader',
          model: 'User',
          select: 'name email'
        }
      })
      .sort({ createdAt: -1 });

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getGroupById = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId)
      .populate('students', 'name email')
      .populate('supervisor', 'name email')
      .populate({
        path: 'schedules',
        populate: [
          { path: 'boardMembers', select: 'name email' },
          { path: 'submissions.uploader', model: 'User', select: 'name email' }
        ]
      });

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Return all submissions for a specific group by aggregating schedule submissions
exports.getGroupSubmissions = async (req, res) => {
  try {
    const { groupId } = req.params;
    const Schedule = require('../models/Schedule');

    // Load group to perform authorization checks and include registration form
    const group = await Group.findById(groupId).populate('students supervisor');
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Authorization: Coordinator can view all; Supervisor can view only groups they supervise;
    // Students can view only their own group's docs. BoardMember/External are denied here.
    if (req.userRole === 'Supervisor') {
      if (!group.supervisor || group.supervisor._id.toString() !== req.userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
    } else if (req.userRole === 'Student') {
      const isMember = group.students.some((s) => s._id.toString() === req.userId);
      if (!isMember) return res.status(403).json({ message: 'Access denied' });
    } else if (req.userRole === 'Coordinator') {
      // allowed
    } else {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Build a normalized submissions array that the frontend expects
    const schedules = await Schedule.find({ groupId }).populate({
      path: 'submissions.uploader',
      model: 'User',
      select: 'name email'
    });

    const submissions = [];

    // Include registration form (proposal) as a top-level submission if present
    if (group.registrationForm && group.registrationForm.url) {
      submissions.push({
        _id: `proposal-${group._id}`,
        title: group.registrationForm.originalName || 'Project Proposal',
        type: 'Proposal',
        createdAt: group.registrationForm.uploadedAt || group.createdAt || group.updatedAt,
        fileUrl: group.registrationForm.url,
      });
    }

    for (const s of schedules) {
      if (s.submissions && s.submissions.length > 0) {
        for (const sub of s.submissions) {
          submissions.push({
            _id: sub._id,
            title: sub.originalName || sub.filename || `${s.stage} Submission`,
            type: s.stage || 'Submission',
            createdAt: sub.uploadedAt || sub.createdAt || s.createdAt,
            fileUrl: sub.url || (sub.filename ? `/uploads/${sub.filename}` : null),
          });
        }
      }
    }

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching group submissions:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Stream the registration form file and force download with original filename
exports.downloadRegistrationForm = async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await Group.findById(groupId);
    if (!group || !group.registrationForm || !group.registrationForm.filename) {
      return res.status(404).json({ message: 'Registration form not found' });
    }

    const filePath = path.join(process.cwd(), 'uploads', group.registrationForm.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on disk' });
    }

    const downloadName = group.registrationForm.originalName || group.registrationForm.filename;
    return res.download(filePath, downloadName);
  } catch (error) {
    console.error('Error downloading registration form:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};
exports.updateGroupStatus = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can update group status' });
    }

    const { groupId } = req.params;
    const { status } = req.body;

    const group = await Group.findByIdAndUpdate(
      groupId,
      { status },
      { new: true }
    ).populate('students');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Trigger notifications to students
    for (const student of group.students) {
      let message = '';
      let notificationType = '';

      if (status === 'Approved') {
        message = `Your proposal "${group.title}" has been approved!`;
        notificationType = 'proposal_approved';
      } else if (status === 'Rejected') {
        message = `Your proposal "${group.title}" has been rejected.`;
        notificationType = 'proposal_rejected';
      } else if (status === 'DefenseScheduled') {
        message = `Defense scheduled for your group "${group.title}".`;
        notificationType = 'defense_scheduled';
      }

      if (message) {
        const notification = new Notification({
          userId: student._id,
          message,
          type: notificationType,
          relatedGroupId: group._id,
        });
        await notification.save();
      }
    }

    res.json({
      message: 'Group status updated successfully',
      group,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.bindStudents = async (req, res) => {
  try {
    const { partnerBindingCode } = req.body;
    const userId = req.userId;

    if (!partnerBindingCode) {
      return res.status(400).json({ message: 'Partner binding code is required' });
    }

    // Find the current user
    const currentUser = await User.findById(userId);
    if (!currentUser || currentUser.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can bind' });
    }

    // Find the partner
    const partner = await User.findOne({ bindingCode: partnerBindingCode });
    if (!partner) {
      return res.status(404).json({ message: 'Invalid binding code' });
    }

    if (partner._id.toString() === userId) {
      return res.status(400).json({ message: 'Cannot bind with yourself' });
    }

    // Check if either user (or both) already has a group
    const existingGroupForPartner = await Group.findOne({ students: partner._id });
    const existingGroupForUser = await Group.findOne({ students: userId });

    // If both already in a group together (group contains both), block
    const bothInSameGroup = await Group.findOne({ students: { $all: [userId, partner._id] } });
    if (bothInSameGroup) {
      return res.status(400).json({ message: 'Both students are already in a group together' });
    }

    // If BOTH students have already submitted proposals (i.e., both have groups),
    // do not allow binding via UI — require coordinator intervention.
    if (existingGroupForPartner && existingGroupForUser) {
      return res.status(400).json({ message: 'Both students have already submitted proposals. Cannot bind. Please contact the Coordinator.' });
    }

    // Link the users (set partner ids)
    currentUser.partnerId = partner._id;
    partner.partnerId = userId;

    await currentUser.save();
    await partner.save();

    // If partner already submitted a solo proposal (existingGroupForPartner exists but doesn't include current user),
    // add current user to that group so the second student is not asked to register again.
    if (existingGroupForPartner && !(existingGroupForPartner.students.map(s => s.toString()).includes(userId))) {
      // Check if adding current user would exceed the 2-student limit
      if (existingGroupForPartner.students.length >= 2) {
        return res.status(400).json({ message: 'Group has reached the maximum of 2 students' });
      }
      existingGroupForPartner.students = Array.from(new Set([...existingGroupForPartner.students.map(s => s.toString()), userId]));
      await existingGroupForPartner.save();
      // populate the updated group for response
      const populated = await Group.findById(existingGroupForPartner._id)
        .populate('students', 'name email')
        .populate('supervisor', 'name email')
        .populate('schedules');

      // Notify coordinator about the update (optional)
      const coordinator = await User.findOne({ role: 'Coordinator' });
      if (coordinator) {
        const notif = new Notification({
          userId: coordinator._id,
          message: `Group "${existingGroupForPartner.title || 'Untitled'}" has been updated to include ${currentUser.name}.`,
          type: 'group_updated',
          relatedGroupId: existingGroupForPartner._id,
        });
        await notif.save();
      }

      // Notify both students
      const notif1 = new Notification({
        userId: currentUser._id,
        message: `You are now part of the group "${existingGroupForPartner.title || 'Untitled'}" submitted by ${partner.name}. No further registration is required.`,
        type: 'binding_success',
        relatedGroupId: existingGroupForPartner._id,
      });
      const notif2 = new Notification({
        userId: partner._id,
        message: `${currentUser.name} has been added to your submitted group "${existingGroupForPartner.title || 'Untitled'}".`,
        type: 'binding_success',
        relatedGroupId: existingGroupForPartner._id,
      });
      await notif1.save();
      await notif2.save();

      return res.json({
        message: 'Students bound and existing proposal updated to include partner',
        group: populated,
        partner: {
          id: partner._id,
          name: partner.name,
          email: partner.email,
        },
      });
    }

    // If current user already has a group (solo) and partner does not, add partner to user's group
    if (existingGroupForUser && !(existingGroupForUser.students.map(s => s.toString()).includes(partner._id.toString()))) {
      // Check if adding partner would exceed the 2-student limit
      if (existingGroupForUser.students.length >= 2) {
        return res.status(400).json({ message: 'Group has reached the maximum of 2 students' });
      }
      existingGroupForUser.students = Array.from(new Set([...existingGroupForUser.students.map(s => s.toString()), partner._id.toString()]));
      await existingGroupForUser.save();
      // populate the updated group for response
      const populatedUserGroup = await Group.findById(existingGroupForUser._id)
        .populate('students', 'name email')
        .populate('supervisor', 'name email')
        .populate('schedules');

      const coordinator2 = await User.findOne({ role: 'Coordinator' });
      if (coordinator2) {
        const notif = new Notification({
          userId: coordinator2._id,
          message: `Group "${existingGroupForUser.title || 'Untitled'}" has been updated to include ${partner.name}.`,
          type: 'group_updated',
          relatedGroupId: existingGroupForUser._id,
        });
        await notif.save();
      }

      const notifA = new Notification({
        userId: currentUser._id,
        message: `${partner.name} has been added to your submitted group "${existingGroupForUser.title || 'Untitled'}".`,
        type: 'binding_success',
        relatedGroupId: existingGroupForUser._id,
      });
      const notifB = new Notification({
        userId: partner._id,
        message: `You are now part of the group "${existingGroupForUser.title || 'Untitled'}" submitted by ${currentUser.name}. No further registration is required.`,
        type: 'binding_success',
        relatedGroupId: existingGroupForUser._id,
      });
      await notifA.save();
      await notifB.save();

      return res.json({
        message: 'Students bound and existing proposal updated to include partner',
        group: populatedUserGroup,
        partner: {
          id: partner._id,
          name: partner.name,
          email: partner.email,
        },
      });
    }

    // No existing groups to merge, just notify both students about successful binding and that one should submit
    const notif1 = new Notification({
      userId: currentUser._id,
      message: `You are now bound with ${partner.name}. You can proceed to register your FYP (one of you should submit the proposal).`,
      type: 'binding_success',
      relatedGroupId: null,
    });
    const notif2 = new Notification({
      userId: partner._id,
      message: `${currentUser.name} has bound with you. You can proceed to register your FYP (one of you should submit the proposal).`,
      type: 'binding_success',
      relatedGroupId: null,
    });
    await notif1.save();
    await notif2.save();
    res.json({
      message: 'Students bound successfully',
      partner: {
        id: partner._id,
        name: partner.name,
        email: partner.email,
      },
    });
  } catch (error) {
    console.error('Error binding students:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getPendingProposals = async (req, res) => {
  try {
    const groups = await Group.find({ status: 'Pending' })
      .populate('students', 'name email')
      .populate('supervisor', 'name email');

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Return groups whose Defense schedule time has been reached (pending defense)
exports.getPendingDefenses = async (req, res) => {
  try {
    // Find all Defense schedules
    const schedules = await Schedule.find({ stage: 'Defense' }).populate('groupId');

    const now = new Date();
    const readyGroupIds = new Set();

    for (const s of schedules) {
      if (!s.groupId) continue;
      // Combine date and time into a single Date object
      const scheduleDate = new Date(s.date);
      // Expect time in HH:mm or HH:mm:ss (24-hour) format
      if (s.time) {
        const parts = s.time.split(':').map(p => parseInt(p, 10));
        if (!isNaN(parts[0])) scheduleDate.setHours(parts[0]);
        if (!isNaN(parts[1])) scheduleDate.setMinutes(parts[1]);
        if (parts[2] && !isNaN(parts[2])) scheduleDate.setSeconds(parts[2]);
      }

      if (scheduleDate <= now) {
        readyGroupIds.add(s.groupId._id.toString());
      }
    }

    // Fetch groups that are ready and have status 'Approved' (pending defense)
    const groups = await Group.find({
      _id: { $in: Array.from(readyGroupIds) },
      status: 'Approved',
    })
      .populate('students', 'name email')
      .populate('supervisor', 'name email')
      .populate('schedules');

    res.json(groups);
  } catch (error) {
    console.error('Error fetching pending defenses:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getUserGroups = async (req, res) => {
  try {
    const userId = req.userId;

    let groups;
    if (req.userRole === 'Student') {
      groups = await Group.find({ students: userId })
        .populate('students', 'name email')
        .populate('supervisor', 'name email')
        .populate('schedules');
    } else if (req.userRole === 'Supervisor') {
      groups = await Group.find({ supervisor: userId })
        .populate('students', 'name email')
        .populate('supervisor', 'name email')
        .populate('schedules');
    } else {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Groups assigned to a board member via schedule.boardMembers
exports.getGroupsForBoard = async (req, res) => {
  try {
    if (req.userRole !== 'BoardMember') return res.status(403).json({ message: 'Only Board Members can access this' });

    // Find all schedules for non-Defense stages (all board members can see all non-Defense schedules)
    const Schedule = require('../models/Schedule');
    let schedules = await Schedule.find({
      stage: { $ne: 'Defense' }  // Exclude Defense stage - all board members see all other stages
    })
      .populate({
        path: 'groupId',
        select: 'title publicId students supervisor',
        populate: [
          { path: 'students', select: 'name email _id' },
          { path: 'supervisor', select: 'name email _id' }
        ]
      });

    const now = new Date();

    // Manually populate submissions.uploader for each schedule
    schedules = await Promise.all(
      schedules.map(async (schedule) => {

        // Check if deadline has passed
        const deadline = new Date(schedule.date);
        if (schedule.time) {
          const parts = schedule.time.split(':').map(p => parseInt(p, 10));
          if (!isNaN(parts[0])) deadline.setHours(parts[0]);
          if (!isNaN(parts[1])) deadline.setMinutes(parts[1]);
          if (parts[2] && !isNaN(parts[2])) deadline.setSeconds(parts[2]);
        }

        if (now < deadline) {
          // If time hasn't passed, clear submissions so they don't show up on dashboard
          schedule.submissions = [];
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

    // Return schedules (not groups) so client can flatten submissions
    res.json(schedules);
  } catch (error) {
    console.error('Error in getGroupsForBoard:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update rejected group with new proposal details (for resubmission)
exports.updateRejectedGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { title, abstract, registrationForm } = req.body;
    const userId = req.userId;

    // Find the group
    const group = await Group.findById(groupId).populate('students');
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    // Verify the user is part of the group
    const isStudent = group.students.some((s) => s._id.toString() === userId);
    if (!isStudent) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    // Verify the group status is Rejected
    if (group.status !== 'Rejected') {
      return res.status(400).json({ message: 'Can only resubmit rejected proposals' });
    }

    // Update the group with new details and change status back to Pending
    group.title = title;
    group.abstract = abstract;
    group.status = 'Pending';

    // Update registration form if provided
    if (registrationForm && registrationForm.url) {
      group.registrationForm = {
        url: registrationForm.url,
        filename: registrationForm.filename,
        originalName: registrationForm.originalName,
        uploadedAt: new Date(),
      };
    }

    await group.save();

    // Trigger notification to coordinator about resubmission
    const coordinator = await User.findOne({ role: 'Coordinator' });
    if (coordinator) {
      const notification = new Notification({
        userId: coordinator._id,
        message: `Resubmitted proposal: ${title}`,
        type: 'proposal_submitted',
        relatedGroupId: group._id,
      });
      await notification.save();
    }

    // Notify students about resubmission
    for (const student of group.students) {
      const notif = new Notification({
        userId: student._id,
        message: `Your proposal "${title}" has been resubmitted.`,
        type: 'proposal_submitted',
        relatedGroupId: group._id,
      });
      await notif.save();
    }

    res.json(group);
  } catch (error) {
    console.error('Error updating rejected group:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Coordinator can change supervisor for a group
exports.changeSupervisor = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can change supervisor' });
    }

    const { groupId } = req.params;
    const { newSupervisorId } = req.body;

    if (!newSupervisorId) {
      return res.status(400).json({ message: 'New supervisor ID is required' });
    }

    // Validate new supervisor exists and is actually a supervisor
    const newSupervisor = await User.findById(newSupervisorId);
    if (!newSupervisor || newSupervisor.role !== 'Supervisor') {
      return res.status(400).json({ message: 'Invalid supervisor' });
    }

    // Find the group
    const group = await Group.findById(groupId).populate('students').populate('supervisor');
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const oldSupervisor = group.supervisor;

    // Check how many active groups the new supervisor has (excluding the current group)
    const newSupervisorGroupCount = await Group.countDocuments({
      supervisor: newSupervisorId,
      _id: { $ne: groupId },
      status: { $in: ['Pending', 'Approved', 'DefenseApproved', 'DefenseRejected'] },
    });

    // Allow Coordinator to reassign even if supervisor has full load, but return a warning
    const warning = newSupervisorGroupCount >= 2 ? 'New supervisor already has 2 active groups; assignment may overload them.' : null;

    // Update the group with new supervisor
    group.supervisor = newSupervisorId;
    await group.save();

    // Populate the updated group with supervisor details
    await group.populate('supervisor', 'name email');

    // Create notification for new supervisor
    const newSupervisorNotif = new Notification({
      userId: newSupervisorId,
      message: `You have been assigned as supervisor for group "${group.title}". ${group.students.map(s => s.name).join(', ')} are the students.`,
      type: 'supervisor_assigned',
      relatedGroupId: groupId,
    });
    await newSupervisorNotif.save();

    // Create notification for old supervisor (if exists)
    if (oldSupervisor) {
      const oldSupervisorNotif = new Notification({
        userId: oldSupervisor._id,
        message: `You have been removed as supervisor from group "${group.title}". ${newSupervisor.name} is the new supervisor.`,
        type: 'supervisor_removed',
        relatedGroupId: groupId,
      });
      await oldSupervisorNotif.save();
    }

    // Create notification for students
    for (const student of group.students) {
      const studentNotif = new Notification({
        userId: student._id,
        message: `Your group's supervisor has been changed to ${newSupervisor.name}.`,
        type: 'supervisor_changed',
        relatedGroupId: groupId,
      });
      await studentNotif.save();
    }

    res.json({
      message: 'Supervisor changed successfully',
      group,
      oldSupervisor: oldSupervisor ? { id: oldSupervisor._id, name: oldSupervisor.name } : null,
      newSupervisor: { id: newSupervisor._id, name: newSupervisor.name },
      warning: warning || null,
    });
  } catch (error) {
    console.error('Error changing supervisor:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Coordinator can delete a group and related data
exports.deleteGroup = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') return res.status(403).json({ message: 'Only Coordinator can delete groups' });

    const { groupId } = req.params;
    const group = await Group.findById(groupId).populate('students');
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Find schedules for this group so we can clean up files and evaluations
    const schedules = await Schedule.find({ groupId });

    // Delete any uploaded files related to schedules (assignments and submissions)
    for (const sched of schedules) {
      try {
        if (sched.assignment && sched.assignment.filename) {
          const ap = path.join(process.cwd(), 'uploads', sched.assignment.filename);
          if (fs.existsSync(ap)) fs.unlinkSync(ap);
        }
        if (sched.submissions && sched.submissions.length > 0) {
          for (const sub of sched.submissions) {
            if (sub.filename) {
              const sp = path.join(process.cwd(), 'uploads', sub.filename);
              if (fs.existsSync(sp)) fs.unlinkSync(sp);
            }
          }
        }
      } catch (e) {
        console.warn('Failed to remove some files for schedule', sched._id, e.message);
      }
    }

    // Delete evaluations for this group
    await Evaluation.deleteMany({ groupId });

    // Delete schedules for this group
    await Schedule.deleteMany({ groupId });

    // Delete notifications related to this group
    await Notification.deleteMany({ relatedGroupId: groupId });

    // Finally delete the group
    await Group.findByIdAndDelete(groupId);

    // Notify students (if any) that group was deleted
    for (const student of group.students) {
      const notif = new Notification({
        userId: student._id,
        message: `Your group "${group.title}" was deleted by the Coordinator.`,
        type: 'group_deleted',
        relatedGroupId: null,
      });
      await notif.save();
    }

    res.json({ message: 'Group and related data deleted successfully' });
  } catch (error) {
    console.error('Error deleting group:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// External evaluators can see FinalViva submissions for groups
exports.getGroupsForExternal = async (req, res) => {
  try {
    if (req.userRole !== 'External') return res.status(403).json({ message: 'Only External evaluators can access this' });

    // Find all FinalViva schedules
    const Schedule = require('../models/Schedule');
    let schedules = await Schedule.find({ stage: 'FinalViva' })
      .populate({
        path: 'groupId',
        select: 'title publicId students supervisor',
        populate: [
          { path: 'students', select: 'name email _id' },
          { path: 'supervisor', select: 'name email _id' }
        ]
      });

    // Manually populate submissions.uploader for each schedule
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
    console.error('Error in getGroupsForExternal:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};