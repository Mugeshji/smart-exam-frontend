import { useState } from 'react';
import { BookOpen, Edit2, ListChecks, Plus, Search, Trash2, X } from 'lucide-react';
import { examApi } from '../../api/examApi';
import { examQuestionApi } from '../../api/examQuestionApi';
import { questionApi } from '../../api/questionApi';
import { formatDateTime, getStatusBadgeClass } from '../../components/AppLayout';

const EMPTY_FORM = {
  examTitle: '',
  subject: '',
  duration: 60,
  totalMarks: 100,
  startTime: '',
  endTime: '',
  status: 'ACTIVE',
};

function toDateTimeInput(value) {
  if (!value) return '';
  return String(value).slice(0, 16);
}

function toLocalDateTimePayload(value) {
  if (!value) return null;
  return value.length === 16 ? `${value}:00` : value;
}

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return err?.message || fallback;
}

export default function AdminExamsTab({ exams, onRefresh }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Manage Exam Questions modal state
  const [managingExam, setManagingExam] = useState(null);
  const [assignedQuestions, setAssignedQuestions] = useState([]);
  const [allQuestions, setAllQuestions] = useState([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState('');
  const [questionMarks, setQuestionMarks] = useState(1);
  const [qModalLoading, setQModalLoading] = useState(false);
  const [qModalError, setQModalError] = useState('');

  const filteredExams = exams.filter((exam) => {
    const matchesStatus =
      statusFilter === 'ALL' ||
      String(exam.status || '').toUpperCase() === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(exam.examTitle || '').toLowerCase().includes(q) ||
      String(exam.subject || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (exam) => {
    setEditingId(exam.examId);
    setForm({
      examTitle: exam.examTitle || '',
      subject: exam.subject || '',
      duration: exam.duration ?? 60,
      totalMarks: exam.totalMarks ?? 100,
      startTime: toDateTimeInput(exam.startTime),
      endTime: toDateTimeInput(exam.endTime),
      status: exam.status || 'ACTIVE',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.examTitle.trim() || !form.subject.trim()) {
      setError('Exam title and subject are required.');
      return;
    }

    const payload = {
      examTitle: form.examTitle.trim(),
      subject: form.subject.trim(),
      duration: Number(form.duration),
      totalMarks: Number(form.totalMarks),
      startTime: toLocalDateTimePayload(form.startTime),
      endTime: toLocalDateTimePayload(form.endTime),
      status: form.status,
    };

    setSaving(true);
    try {
      if (editingId) {
        await examApi.updateExam(editingId, payload);
      } else {
        await examApi.addExam(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save exam.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (exam) => {
    if (!window.confirm(`Delete exam "${exam.examTitle}"?`)) return;
    try {
      await examApi.deleteExam(exam.examId);
      await onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete exam.');
    }
  };

  const syncExamTotalMarks = async (exam, assignedList) => {
    const computedTotal = assignedList.reduce(
      (sum, item) => sum + (Number(item.marks) || 0),
      0
    );
    if (computedTotal > 0 && computedTotal !== Number(exam.totalMarks)) {
      await examApi.updateExam(exam.examId, {
        examTitle: exam.examTitle,
        subject: exam.subject,
        duration: Number(exam.duration),
        totalMarks: computedTotal,
        startTime: toLocalDateTimePayload(exam.startTime),
        endTime: toLocalDateTimePayload(exam.endTime),
        status: exam.status,
      });
      setManagingExam((prev) =>
        prev ? { ...prev, totalMarks: computedTotal } : prev
      );
      await onRefresh();
    }
  };

  const openManageQuestions = async (exam, syncTotal = false) => {
    setManagingExam(exam);
    setQModalError('');
    setQModalLoading(true);
    try {
      const [assignedRes, allRes] = await Promise.all([
        examQuestionApi.getByExam(exam.examId),
        questionApi.getAllQuestions(),
      ]);
      const assigned = Array.isArray(assignedRes.data) ? assignedRes.data : [];
      const all = Array.isArray(allRes.data) ? allRes.data : [];
      setAssignedQuestions(assigned);
      setAllQuestions(all);

      if (syncTotal) {
        await syncExamTotalMarks(exam, assigned);
      }

      const assignedIds = new Set(assigned.map((item) => item.questionId));
      const firstUnassigned = all.find((q) => !assignedIds.has(q.questionId));
      setSelectedQuestionId(firstUnassigned ? String(firstUnassigned.questionId) : '');
      setQuestionMarks(1);
    } catch (err) {
      setQModalError(
        extractApiError(err, 'Failed to load exam questions. Ensure /api/exam-questions exists on backend.')
      );
    } finally {
      setQModalLoading(false);
    }
  };

  const handleAssignQuestion = async (e) => {
    e.preventDefault();
    if (!managingExam || !selectedQuestionId) return;
    setQModalError('');
    try {
      await examQuestionApi.assignQuestion(
        managingExam.examId,
        Number(selectedQuestionId),
        Number(questionMarks) || 1
      );
      await openManageQuestions(managingExam, true);
    } catch (err) {
      setQModalError(extractApiError(err, 'Failed to assign question.'));
    }
  };

  const handleRemoveAssigned = async (questionId) => {
    if (!managingExam) return;
    setQModalError('');
    try {
      await examQuestionApi.removeQuestion(managingExam.examId, questionId);
      await openManageQuestions(managingExam, true);
    } catch (err) {
      setQModalError(extractApiError(err, 'Failed to remove question.'));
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
              placeholder="Search by title or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="control-input"
            style={{ width: 'auto', minWidth: '150px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="UPCOMING">UPCOMING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="DRAFT">DRAFT</option>
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          Add Exam
        </button>
      </div>

      <div className="table-wrapper">
        {filteredExams.length === 0 ? (
          <div className="empty-state">
            <BookOpen size={36} style={{ marginBottom: '10px', opacity: 0.5 }} />
            <p>No exams found. Click &ldquo;Add Exam&rdquo; to create one.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Exam Title</th>
                <th>Subject</th>
                <th>Duration</th>
                <th>Total Marks</th>
                <th>Schedule</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredExams.map((exam) => (
                <tr key={exam.examId}>
                  <td>#{exam.examId}</td>
                  <td style={{ fontWeight: 600 }}>{exam.examTitle}</td>
                  <td>{exam.subject}</td>
                  <td>{exam.duration} mins</td>
                  <td>{exam.totalMarks}</td>
                  <td style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
                    <div>Start: {formatDateTime(exam.startTime)}</div>
                    <div>End: {formatDateTime(exam.endTime)}</div>
                  </td>
                  <td>
                    <span className={getStatusBadgeClass(exam.status)}>
                      {exam.status || 'UNKNOWN'}
                    </span>
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Assign questions"
                        onClick={() => openManageQuestions(exam)}
                      >
                        <ListChecks size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit exam"
                        onClick={() => openEditModal(exam)}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Delete exam"
                        onClick={() => handleDelete(exam)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {managingExam && (
        <div className="modal-backdrop" onClick={() => setManagingExam(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: '640px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Questions for {managingExam.examTitle}</h2>
                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                  Total Assigned Marks:{' '}
                  <strong>
                    {assignedQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setManagingExam(null)}
              >
                <X size={18} />
              </button>
            </div>

            {qModalError && <div className="banner-error">{qModalError}</div>}

            <form
              onSubmit={handleAssignQuestion}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '20px',
                alignItems: 'flex-end',
              }}
            >
              <div className="form-group" style={{ flex: 1, minWidth: '220px' }}>
                <label className="form-label">Select Question</label>
                <select
                  className="control-input"
                  value={selectedQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                  disabled={qModalLoading}
                >
                  <option value="">-- Choose a question --</option>
                  {allQuestions
                    .filter(
                      (q) =>
                        !assignedQuestions.some((a) => a.questionId === q.questionId)
                    )
                    .map((q) => (
                      <option key={q.questionId} value={q.questionId}>
                        #{q.questionId} — {q.question}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-group" style={{ width: '100px' }}>
                <label className="form-label">Marks</label>
                <input
                  type="number"
                  min="1"
                  className="control-input"
                  value={questionMarks}
                  onChange={(e) => setQuestionMarks(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={!selectedQuestionId || qModalLoading}
              >
                <Plus size={16} />
                Assign
              </button>
            </form>

            {qModalLoading ? (
              <div className="empty-state">Loading questions...</div>
            ) : assignedQuestions.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 12px' }}>
                No questions assigned to this exam yet.
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Question</th>
                      <th>Marks</th>
                      <th>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedQuestions.map((item) => (
                      <tr key={item.questionId}>
                        <td>#{item.questionId}</td>
                        <td>{item.question}</td>
                        <td style={{ fontWeight: 600 }}>{item.marks}</td>
                        <td>
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => handleRemoveAssigned(item.questionId)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Exam' : 'Create New Exam'}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {error && <div className="banner-error">{error}</div>}

            <form className="auth-form" onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Exam Title</label>
                <input
                  type="text"
                  className="control-input"
                  value={form.examTitle}
                  onChange={(e) => setForm({ ...form, examTitle: e.target.value })}
                  placeholder="e.g., Java Core Mid-Term"
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    type="text"
                    className="control-input"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="e.g., Computer Science"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="control-input"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Duration (minutes)</label>
                  <input
                    type="number"
                    min="1"
                    className="control-input"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Total Marks</label>
                  <input
                    type="number"
                    min="1"
                    className="control-input"
                    value={form.totalMarks}
                    onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Start Time</label>
                  <input
                    type="datetime-local"
                    className="control-input"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">End Time</label>
                  <input
                    type="datetime-local"
                    className="control-input"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Exam' : 'Create Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
