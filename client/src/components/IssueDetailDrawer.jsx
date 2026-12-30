import { useState } from 'react';

const STATUSES = ['Open', 'In Progress', 'In Review', 'Resolved'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function IssueDetailDrawer({ issue, currentUser, onClose, onUpdate, onAddComment, onDelete }) {
  const [commentText, setCommentText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!issue) return null;

  const canDelete =
    currentUser?.role === 'lead' || String(issue.createdBy?._id || issue.createdBy) === String(currentUser?.id);

  async function handleFieldChange(field, value) {
    setError('');
    setBusy(true);
    try {
      await onUpdate(issue._id, { [field]: value });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setError('');
    setBusy(true);
    try {
      await onAddComment(issue._id, commentText.trim());
      setCommentText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setError('');
    setBusy(true);
    try {
      await onDelete(issue._id);
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <aside className="drawer-backdrop" aria-label="Issue details">
      <div className="drawer-panel">
        <div className="modal-header">
          <span className="pill">{issue.module}</span>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <h3>{issue.title}</h3>
        <p className="issue-desc">{issue.description}</p>

        {error && <div className="alert-error">{error}</div>}

        <div className="form-row">
          <label>
            Status
            <select
              value={issue.status}
              disabled={busy}
              onChange={(e) => handleFieldChange('status', e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select
              value={issue.priority}
              disabled={busy}
              onChange={(e) => handleFieldChange('priority', e.target.value)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="meta-line">
          <span>
            <strong>Assignee:</strong> {issue.assigneeName || 'Unassigned'}
          </span>
          <span>
            <strong>Reporter:</strong> {issue.createdBy?.name || 'Team Member'}
          </span>
        </div>

        <div className="comments-section">
          <h4>Activity &amp; Comments ({issue.comments?.length || 0})</h4>
          <div className="comments-list">
            {(!issue.comments || issue.comments.length === 0) && (
              <p className="muted">No comments yet. Post an update below.</p>
            )}
            {issue.comments?.map((c) => (
              <div key={c._id} className="comment-item">
                <div className="comment-head">
                  <strong>{c.authorName}</strong>
                  <small>{new Date(c.createdAt).toLocaleString()}</small>
                </div>
                <p>{c.text}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleCommentSubmit} className="comment-form">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a status update or debugging note..."
              disabled={busy}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !commentText.trim()}>
              Post
            </button>
          </form>
        </div>

        {canDelete && (
          <div className="drawer-footer">
            <button className="btn btn-danger" onClick={handleDelete} disabled={busy}>
              Delete Issue
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
