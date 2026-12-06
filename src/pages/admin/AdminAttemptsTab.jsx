import { useState } from 'react';
import { ClipboardList, Search, Trash2 } from 'lucide-react';
import { attemptApi } from '../../api/attemptApi';
import { formatDateTime, getStatusBadgeClass } from '../../components/AppLayout';

export default function AdminAttemptsTab({ attempts, onRefresh }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredAttempts = attempts.filter((attempt) => {
    const matchesStatus =
      statusFilter === 'ALL' ||
      String(attempt.status || '').toUpperCase() === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(attempt.student?.name || '').toLowerCase().includes(q) ||
      String(attempt.student?.email || '').toLowerCase().includes(q) ||
      String(attempt.exam?.examTitle || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleDelete = async (attempt) => {
    if (!window.confirm(`Delete attempt #${attempt.attemptId}?`)) return;
    try {
      await attemptApi.deleteAttempt(attempt.attemptId);
      await onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete attempt.');
    }
  };

  return (
    <div>
      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              className="control-input with-icon"
              placeholder="Search student or exam..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="control-input"
            style={{ width: 'auto', minWidth: '160px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="SUBMITTED">SUBMITTED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
        </div>
      </div>

      <div className="table-wrapper">
        {filteredAttempts.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={36} style={{ marginBottom: '10px', opacity: 0.5 }} />
            <p>No exam attempts recorded yet.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Exam</th>
                <th>Score</th>
                <th>Started</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAttempts.map((attempt) => (
                <tr key={attempt.attemptId}>
                  <td>#{attempt.attemptId}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {attempt.student?.name || `User #${attempt.student?.userId || '—'}`}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      {attempt.student?.email || ''}
                    </div>
                  </td>
                  <td>{attempt.exam?.examTitle || `Exam #${attempt.exam?.examId || '—'}`}</td>
                  <td style={{ fontWeight: 600 }}>
                    {attempt.obtainedMarks ?? '—'}
                    {attempt.exam?.totalMarks ? ` / ${attempt.exam.totalMarks}` : ''}
                  </td>
                  <td style={{ fontSize: '12.5px' }}>{formatDateTime(attempt.startedAt)}</td>
                  <td style={{ fontSize: '12.5px' }}>{formatDateTime(attempt.submittedAt)}</td>
                  <td>
                    <span className={getStatusBadgeClass(attempt.status)}>
                      {attempt.status || 'UNKNOWN'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete attempt"
                      onClick={() => handleDelete(attempt)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
