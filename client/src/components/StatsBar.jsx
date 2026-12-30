export default function StatsBar({ stats }) {
  const byStatus = stats?.byStatus || {};
  const byPriority = stats?.byPriority || {};

  return (
    <section className="stats-grid" aria-label="Issue summary metrics">
      <div className="stat-card">
        <span className="stat-label">Total Issues</span>
        <strong className="stat-value">{stats?.total ?? 0}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Open</span>
        <strong className="stat-value tone-blue">{byStatus.Open ?? 0}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">In Progress</span>
        <strong className="stat-value tone-amber">{byStatus['In Progress'] ?? 0}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Resolved</span>
        <strong className="stat-value tone-green">{byStatus.Resolved ?? 0}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Critical Priority</span>
        <strong className="stat-value tone-red">{byPriority.Critical ?? 0}</strong>
      </div>
    </section>
  );
}
