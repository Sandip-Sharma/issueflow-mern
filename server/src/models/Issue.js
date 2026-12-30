import mongoose from 'mongoose';

export const ISSUE_STATUSES = ['Open', 'In Progress', 'In Review', 'Resolved'];
export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
  },
  { timestamps: true }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: 'Open',
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'Medium',
    },
    module: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [60, 'Module name cannot exceed 60 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assigneeName: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: [80, 'Assignee name cannot exceed 80 characters'],
    },
    comments: [commentSchema],
  },
  { timestamps: true }
);

issueSchema.index({ status: 1, priority: 1, createdAt: -1 });
issueSchema.index({ createdBy: 1 });
issueSchema.index({ module: 1 });

export default mongoose.model('Issue', issueSchema);
