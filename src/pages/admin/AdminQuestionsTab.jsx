import { useState } from 'react';
import { Edit2, HelpCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { questionApi } from '../../api/questionApi';

const EMPTY_FORM = {
  question: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  answer: 'A',
};

export default function AdminQuestionsTab({ questions, onRefresh }) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredQuestions = questions.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(item.question || '').toLowerCase().includes(q) ||
      String(item.optionA || '').toLowerCase().includes(q) ||
      String(item.optionB || '').toLowerCase().includes(q) ||
      String(item.optionC || '').toLowerCase().includes(q) ||
      String(item.optionD || '').toLowerCase().includes(q)
    );
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.questionId);
    setForm({
      question: item.question || '',
      optionA: item.optionA || '',
      optionB: item.optionB || '',
      optionC: item.optionC || '',
      optionD: item.optionD || '',
      answer: item.answer || 'A',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !form.question.trim() ||
      !form.optionA.trim() ||
      !form.optionB.trim() ||
      !form.optionC.trim() ||
      !form.optionD.trim()
    ) {
      setError('Question text and all four options (A–D) are required.');
      return;
    }

    const payload = {
      question: form.question.trim(),
      optionA: form.optionA.trim(),
      optionB: form.optionB.trim(),
      optionC: form.optionC.trim(),
      optionD: form.optionD.trim(),
      answer: form.answer,
    };

    setSaving(true);
    try {
      if (editingId) {
        await questionApi.updateQuestion(editingId, payload);
      } else {
        await questionApi.addQuestion(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Failed to save question.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete question #${item.questionId}?`)) return;
    try {
      await questionApi.deleteQuestion(item.questionId);
      await onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete question.');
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
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          Add Question
        </button>
      </div>

      <div className="table-wrapper">
        {filteredQuestions.length === 0 ? (
          <div className="empty-state">
            <HelpCircle size={36} style={{ marginBottom: '10px', opacity: 0.5 }} />
            <p>No questions found. Click &ldquo;Add Question&rdquo; to create one.</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Question</th>
                <th>Options</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuestions.map((item) => (
                <tr key={item.questionId}>
                  <td>#{item.questionId}</td>
                  <td style={{ fontWeight: 500, maxWidth: '340px' }}>{item.question}</td>
                  <td style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
                    <div>
                      <strong>A:</strong> {item.optionA} &nbsp;|&nbsp; <strong>B:</strong>{' '}
                      {item.optionB}
                    </div>
                    <div style={{ marginTop: '3px' }}>
                      <strong>C:</strong> {item.optionC} &nbsp;|&nbsp; <strong>D:</strong>{' '}
                      {item.optionD}
                    </div>
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit question"
                        onClick={() => openEditModal(item)}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Delete question"
                        onClick={() => handleDelete(item)}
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

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Question' : 'Add New Question'}</h2>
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
                <label className="form-label">Question Text</label>
                <textarea
                  rows={3}
                  className="control-input"
                  value={form.question}
                  onChange={(e) => setForm({ ...form, question: e.target.value })}
                  placeholder="Enter the question..."
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Option A</label>
                  <input
                    type="text"
                    className="control-input"
                    value={form.optionA}
                    onChange={(e) => setForm({ ...form, optionA: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Option B</label>
                  <input
                    type="text"
                    className="control-input"
                    value={form.optionB}
                    onChange={(e) => setForm({ ...form, optionB: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Option C</label>
                  <input
                    type="text"
                    className="control-input"
                    value={form.optionC}
                    onChange={(e) => setForm({ ...form, optionC: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Option D</label>
                  <input
                    type="text"
                    className="control-input"
                    value={form.optionD}
                    onChange={(e) => setForm({ ...form, optionD: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Correct Answer{' '}
                  {editingId && (
                    <span style={{ fontWeight: 400, color: 'var(--color-text-muted)' }}>
                      (confirm correct option when updating)
                    </span>
                  )}
                </label>
                <select
                  className="control-input"
                  value={form.answer}
                  onChange={(e) => setForm({ ...form, answer: e.target.value })}
                >
                  <option value="A">Option A</option>
                  <option value="B">Option B</option>
                  <option value="C">Option C</option>
                  <option value="D">Option D</option>
                </select>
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
                  {saving ? 'Saving...' : editingId ? 'Update Question' : 'Add Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
