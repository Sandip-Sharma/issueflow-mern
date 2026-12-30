import Issue, { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';
import { AppError } from '../middleware/errorHandler.js';

export async function listIssues(req, res, next) {
  try {
    const { status, priority, search, module: mod } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      if (!ISSUE_STATUSES.includes(status)) {
        throw new AppError(`Invalid status filter: ${status}`, 400);
      }
      filter.status = status;
    }

    if (priority && priority !== 'All') {
      if (!ISSUE_PRIORITIES.includes(priority)) {
        throw new AppError(`Invalid priority filter: ${priority}`, 400);
      }
      filter.priority = priority;
    }

    if (mod && mod !== 'All') {
      filter.module = mod;
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ title: regex }, { description: regex }, { assigneeName: regex }, { module: regex }];
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

    const issues = await Issue.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json({ issues });
  } catch (err) {
    next(err);
  }
}

export async function getStats(req, res, next) {
  try {
    const [statusCounts, priorityCounts, total] = await Promise.all([
      Issue.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Issue.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Issue.countDocuments(),
    ]);

    const byStatus = Object.fromEntries(ISSUE_STATUSES.map((s) => [s, 0]));
    for (const row of statusCounts) byStatus[row._id] = row.count;

    const byPriority = Object.fromEntries(ISSUE_PRIORITIES.map((p) => [p, 0]));
    for (const row of priorityCounts) byPriority[row._id] = row.count;

    res.json({ total, byStatus, byPriority });
  } catch (err) {
    next(err);
  }
}

export async function getIssueById(req, res, next) {
  try {
    const issue = await Issue.findById(req.params.id).populate('createdBy', 'name email role');
    if (!issue) {
      throw new AppError('Issue not found', 404);
    }
    res.json({ issue });
  } catch (err) {
    next(err);
  }
}

export async function createIssue(req, res, next) {
  try {
    const { title, description, priority, status, module, assigneeName } = req.body || {};
    if (!title || !description) {
      throw new AppError('Title and description are required', 400);
    }

    const issue = await Issue.create({
      title,
      description,
      priority: priority || 'Medium',
      status: status || 'Open',
      module: module || 'General',
      assigneeName: assigneeName || 'Unassigned',
      createdBy: req.user._id,
    });

    const populated = await issue.populate('createdBy', 'name email role');
    res.status(201).json({ issue: populated });
  } catch (err) {
    next(err);
  }
}

export async function updateIssue(req, res, next) {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      throw new AppError('Issue not found', 404);
    }

    const allowedFields = ['title', 'description', 'status', 'priority', 'module', 'assigneeName'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        issue[field] = req.body[field];
      }
    }

    await issue.save();
    const populated = await issue.populate('createdBy', 'name email role');
    res.json({ issue: populated });
  } catch (err) {
    next(err);
  }
}

export async function addComment(req, res, next) {
  try {
    const { text } = req.body || {};
    if (!text || !String(text).trim()) {
      throw new AppError('Comment text cannot be empty', 400);
    }

    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      throw new AppError('Issue not found', 404);
    }

    issue.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      text: String(text).trim(),
    });

    await issue.save();
    const populated = await issue.populate('createdBy', 'name email role');
    res.status(201).json({ issue: populated });
  } catch (err) {
    next(err);
  }
}

export async function deleteIssue(req, res, next) {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      throw new AppError('Issue not found', 404);
    }

    const isOwner = String(issue.createdBy) === String(req.user._id);
    const isLead = req.user.role === 'lead';
    if (!isOwner && !isLead) {
      throw new AppError('Only the issue creator or a team lead can delete this issue', 403);
    }

    await issue.deleteOne();
    res.json({ message: 'Issue deleted', id: req.params.id });
  } catch (err) {
    next(err);
  }
}
