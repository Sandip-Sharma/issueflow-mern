const STATUSES = ['All', 'Open', 'In Progress', 'In Review', 'Resolved'];
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Critical'];

export default function IssueFilters({ filters, onChange }) {
  return (
    <div className="filter-bar">
      <input
        type="search"
        placeholder="Search title, module, or assignee..."
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
      />

      <select
        aria-label="Filter by status"
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value })}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            Status: {s}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by priority"
        value={filters.priority}
        onChange={(e) => onChange({ ...filters, priority: e.target.value })}
      >
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            Priority: {p}
          </option>
        ))}
      </select>
    </div>
  );
}
