const Evaluation = require('../models/Evaluation');
const Config = require('../models/Config');
const Schedule = require('../models/Schedule');
const Group = require('../models/Group');

exports.createEvaluation = async (req, res) => {
  try {
    const { groupId, scheduleId, submissionId, stage, score, comments } = req.body;
    const evaluatorId = req.userId;

    if (!groupId || !scheduleId || !submissionId || !stage || !score) {
      return res.status(400).json({ message: 'Required fields missing' });
    }

    // Verify schedule and submission existence
    const schedule = await Schedule.findById(scheduleId);
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });
    const submission = (schedule.submissions || []).find(s => s._id.toString() === submissionId.toString());
    if (!submission) return res.status(404).json({ message: 'Submission not found on schedule' });

    // Prevent the same evaluator from evaluating the same submission more than once
    const existingByEvaluator = await Evaluation.findOne({ submissionId, evaluatorId });
    if (existingByEvaluator) {
      return res.status(400).json({ message: 'You have already evaluated this submission for the selected stage' });
    }

    // Get config weightages
    let config = await Config.findOne({});
    if (!config) {
      config = new Config();
      await config.save();
    }

    let weight = 0;
    if (stage === 'Interim1') weight = config.interim1Weight || 0;
    else if (stage === 'Interim2') weight = config.interim2Weight || 0;
    else if (stage === 'FinalViva') weight = config.finalWeight || 0;

    // score is 1-5; normalize to 0-100 then apply weight
    const normalized = ((score - 1) / 4) * 100; // 1->0, 5->100
    const weightedScore = (normalized * weight) / 100;

    const evaluation = new Evaluation({
      groupId,
      scheduleId,
      submissionId,
      evaluatorId,
      stage,
      score,
      weightedScore,
      comments,
    });

    await evaluation.save();
    
    // Do NOT change schedule.status here and do NOT overwrite group aggregate scores.
    // Multiple evaluators are allowed; aggregation is provided by a separate endpoint.

    res.status(201).json({ message: 'Evaluation saved', evaluation });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getEvaluationsByGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const evaluations = await Evaluation.find({ groupId }).populate('evaluatorId', 'name email').sort({ createdAt: -1 });
    res.json(evaluations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getGroupScores = async (req, res) => {
  try {
    const { groupId } = req.params;
    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Aggregate evaluations by stage
    const evaluations = await Evaluation.find({ groupId }).populate('evaluatorId', 'name email');
    const stages = {};
    for (const ev of evaluations) {
      if (!stages[ev.stage]) stages[ev.stage] = { evaluations: [], avgScore: 0, avgWeighted: 0 };
      stages[ev.stage].evaluations.push(ev);
    }

    // compute averages
    for (const [stage, data] of Object.entries(stages)) {
      const total = data.evaluations.reduce((s, e) => s + (e.score || 0), 0);
      const totalWeighted = data.evaluations.reduce((s, e) => s + (e.weightedScore || 0), 0);
      data.avgScore = data.evaluations.length ? total / data.evaluations.length : null;
      data.avgWeighted = data.evaluations.length ? totalWeighted / data.evaluations.length : null;
    }

    res.json({ groupId: group._id, title: group.title, stages });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
