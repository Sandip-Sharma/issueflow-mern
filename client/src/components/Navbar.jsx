export default function Navbar({ user, onLogout, onOpenNew }) {
  return (
    <header className="navbar">
      <div className="nav-brand">
        <span className="brand-mark">IF</span>
        <div>
          <strong>IssueFlow</strong>
          <span className="brand-sub">MERN Bug &amp; Sprint Tracker</span>
        </div>
      </div>

      {user && (
        <div className="nav-actions">
          <button className="btn btn-primary" onClick={onOpenNew}>
            + New Issue
          </button>
          <div className="user-chip">
            <span>{user.name}</span>
            <small>{user.role}</small>
          </div>
          <button className="btn btn-outline" onClick={onLogout}>
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
}
