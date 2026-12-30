import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api/client.js';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import AuthForm from './components/AuthForm.jsx';
import StatsBar from './components/StatsBar.jsx';
import IssueFilters from './components/IssueFilters.jsx';
import IssueFormModal from './components/IssueFormModal.jsx';
import IssueDetailDrawer from './components/IssueDetailDrawer.jsx';

export default function App() {
  const { user, loading: authLoading, logout } = useAuth();
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ search: '', status: 'All', priority: 'All' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadWorkspace = useCallback(async (signal) => {
    if (!user) return;
    setLoadingData(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.status !== 'All') params.set('status', filters.status);
      if (filters.priority !== 'All') params.set('priority', filters.priority);
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

      const [issuesRes, statsRes] = await Promise.all([
        apiRequest(`/issues?${params.toString()}`, { signal }),
        apiRequest('/issues/stats', { signal }),
      ]);
      setIssues(issuesRes.issues);
      setStats(statsRes);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      setLoadingData(false);
    }
  }, [user, filters.status, filters.priority, debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [loadWorkspace]);

  async function handleCreateIssue(payload) {
    await apiRequest('/issues', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await loadWorkspace();
  }

  async function handleUpdateIssue(id, updates) {
    const res = await apiRequest(`/issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    setIssues((prev) => prev.map((item) => (item._id === id ? res.issue : item)));
    const statsRes = await apiRequest('/issues/stats');
    setStats(statsRes);
  }

  async function handleAddComment(id, text) {
    const res = await apiRequest(`/issues/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    setIssues((prev) => prev.map((item) => (item._id === id ? res.issue : item)));
  }

  async function handleDeleteIssue(id) {
    await apiRequest(`/issues/${id}`, { method: 'DELETE' });
    setSelectedId(null);
    await loadWorkspace();
  }

  const selectedIssue = issues.find((item) => item._id === selectedId) || null;

  if (authLoading) {
    return <div className="center-msg">Loading IssueFlow...</div>;
  }

  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={logout} onOpenNew={() => setShowNewModal(true)} />

      {!user ? (
        <AuthForm />
      ) : (
        <main className="container">
          <StatsBar stats={stats} />
          <IssueFilters filters={filters} onChange={setFilters} />

          {error && <div className="alert-error">{error}</div>}

          {loadingData ? (
            <div className="empty-box">Loading issues...</div>
          ) : issues.length === 0 ? (
            <div className="empty-box">
              No issues match your current filters. Click <strong>+ New Issue</strong> to add one.
            </div>
          ) : (
            <div className="issue-table-wrap">
              <table className="issue-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Module</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assignee</th>
                    <th>Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr
                      key={issue._id}
                      tabIndex={0}
                      role="button"
                      onClick={() => setSelectedId(issue._id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(issue._id);
                        }
                      }}
                    >
                      <td>
                        <strong>{issue.title}</strong>
                      </td>
                      <td>
                        <span className="pill">{issue.module}</span>
                      </td>
                      <td>
                        <span className={`badge status-${issue.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {issue.status}
                        </span>
                      </td>
                      <td>
                        <span className={`badge prio-${issue.priority.toLowerCase()}`}>
                          {issue.priority}
                        </span>
                      </td>
                      <td>{issue.assigneeName || 'Unassigned'}</td>
                      <td>{issue.comments?.length || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      )}

      {showNewModal && (
        <IssueFormModal onClose={() => setShowNewModal(false)} onCreate={handleCreateIssue} />
      )}

      <IssueDetailDrawer
        issue={selectedIssue}
        currentUser={user}
        onClose={() => setSelectedId(null)}
        onUpdate={handleUpdateIssue}
        onAddComment={handleAddComment}
        onDelete={handleDeleteIssue}
      />
    </div>
  );
}
