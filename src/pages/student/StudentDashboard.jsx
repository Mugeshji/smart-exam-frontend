import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
  Search,
} from 'lucide-react';
import { attemptApi } from '../../api/attemptApi';
import { examApi } from '../../api/examApi';
import AppLayout, {
  formatDateTime,
  getStatusBadgeClass,
} from '../../components/AppLayout';
import { useAuth } from '../../context/AuthContext';

function isAttemptSubmitted(attempt) {
  if (!attempt) return false;
  const s = String(attempt.status || '').toUpperCase();
  return Boolean(attempt.submittedAt) || s === 'SUBMITTED' || s === 'COMPLETED';
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState(null);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!user?.userId) return;
    setLoading(true);
    setError('');
    try {
      const [examsRes, attemptsRes] = await Promise.all([
        examApi.getAllExams(),
        attemptApi.getAttemptsByStudent(user.userId),
      ]);
      setExams(Array.isArray(examsRes.data) ? examsRes.data : []);
      setAttempts(Array.isArray(attemptsRes.data) ? attemptsRes.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load exams. Please ensure the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  }, [user?.userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const attemptByExamId = useMemo(() => {
    const map = new Map();
    for (const attempt of attempts) {
      const examId = attempt.exam?.examId;
      if (examId != null) {
        map.set(examId, attempt);
      }
    }
    return map;
  }, [attempts]);

  const completedAttempts = useMemo(
    () => attempts.filter(isAttemptSubmitted),
    [attempts]
  );

  const avgScore = useMemo(() => {
    if (completedAttempts.length === 0) return '—';
    const total = completedAttempts.reduce(
      (sum, a) => sum + (Number(a.obtainedMarks) || 0),
      0
    );
    return (total / completedAttempts.length).toFixed(1);
  }, [completedAttempts]);

  const filteredExams = exams.filter((exam) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(exam.examTitle || '').toLowerCase().includes(q) ||
      String(exam.subject || '').toLowerCase().includes(q)
    );
  });

  const handleStartExam = async (exam) => {
    const existing = attemptByExamId.get(exam.examId);
    if (existing) {
      if (isAttemptSubmitted(existing)) {
        navigate(`/student/results/${existing.attemptId}`);
      } else {
        navigate(`/student/exam/${existing.attemptId}`);
      }
      return;
    }

    setStartingId(exam.examId);
    setError('');
    try {
      const res = await attemptApi.startExam(user.userId, exam.examId);
      navigate(`/student/exam/${res.data.attemptId}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Could not start exam. Please try again.'
      );
    } finally {
      setStartingId(null);
    }
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1>Student Dashboard</h1>
          <p>Welcome back, {user?.name}. Browse available exams and track your results.</p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="banner-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div
            className="stat-icon"
            style={{
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
            }}
          >
            <BookOpen size={22} />
          </div>
          <div>
            <div className="stat-value">{exams.length}</div>
            <div className="stat-label">Available Exams</div>
          </div>
        </div>

        <div className="stat-card">
          <div
            className="stat-icon"
            style={{
              backgroundColor: 'var(--color-success-bg)',
              color: 'var(--color-success)',
            }}
          >
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="stat-value">{completedAttempts.length}</div>
            <div className="stat-label">Completed Exams</div>
          </div>
        </div>

        <div className="stat-card">
          <div
            className="stat-icon"
            style={{
              backgroundColor: 'var(--color-accent-light)',
              color: 'var(--color-accent)',
            }}
          >
            <Award size={22} />
          </div>
          <div>
            <div className="stat-value">{avgScore}</div>
            <div className="stat-label">Average Score</div>
          </div>
        </div>
      </div>

      <div className="toolbar">
        <h2 style={{ fontSize: '18px' }}>Available Exams</h2>
        <div className="search-input-box">
          <Search size={16} />
          <input
            type="text"
            className="control-input with-icon"
            placeholder="Search exams by title or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filteredExams.length === 0 ? (
        <div className="card empty-state">
          <BookOpen size={36} style={{ marginBottom: '10px', opacity: 0.5 }} />
          <p>No exams available right now.</p>
        </div>
      ) : (
        <div className="cards-grid" style={{ marginBottom: '36px' }}>
          {filteredExams.map((exam) => {
            const attempt = attemptByExamId.get(exam.examId);
            const submitted = isAttemptSubmitted(attempt);
            const examStatus = String(exam.status || '').toUpperCase();
            const isClosed = examStatus === 'COMPLETED' || examStatus === 'CLOSED';

            return (
              <div key={exam.examId} className="exam-card">
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--color-primary)',
                          textTransform: 'uppercase',
                        }}
                      >
                        {exam.subject}
                      </span>
                      <h3 style={{ fontSize: '17px', marginTop: '4px' }}>
                        {exam.examTitle}
                      </h3>
                    </div>
                    <span className={getStatusBadgeClass(exam.status)}>
                      {exam.status || 'ACTIVE'}
                    </span>
                  </div>

                  <div className="exam-meta">
                    <span>
                      <Clock size={14} /> {exam.duration} mins
                    </span>
                    <span>
                      <Award size={14} /> {exam.totalMarks} marks
                    </span>
                  </div>

                  {(exam.startTime || exam.endTime) && (
                    <div
                      style={{
                        marginTop: '10px',
                        fontSize: '12.5px',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      {exam.startTime && <div>Starts: {formatDateTime(exam.startTime)}</div>}
                      {exam.endTime && <div>Ends: {formatDateTime(exam.endTime)}</div>}
                    </div>
                  )}
                </div>

                <div>
                  {submitted ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => navigate(`/student/results/${attempt.attemptId}`)}
                    >
                      <CheckCircle2 size={16} />
                      View Result ({attempt.obtainedMarks ?? 0} / {exam.totalMarks})
                    </button>
                  ) : attempt ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => navigate(`/student/exam/${attempt.attemptId}`)}
                    >
                      <Play size={16} />
                      Resume Exam
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={isClosed || startingId === exam.examId}
                      onClick={() => handleStartExam(exam)}
                    >
                      <Play size={16} />
                      {startingId === exam.examId
                        ? 'Starting...'
                        : isClosed
                        ? 'Exam Closed'
                        : 'Start Exam'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {attempts.length > 0 && (
        <div>
          <h2 style={{ fontSize: '18px', marginBottom: '14px' }}>My Attempt History</h2>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Subject</th>
                  <th>Score</th>
                  <th>Started</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((attempt) => {
                  const submitted = isAttemptSubmitted(attempt);
                  return (
                    <tr key={attempt.attemptId}>
                      <td style={{ fontWeight: 600 }}>
                        {attempt.exam?.examTitle || `Exam #${attempt.exam?.examId}`}
                      </td>
                      <td>{attempt.exam?.subject || '—'}</td>
                      <td style={{ fontWeight: 600 }}>
                        {attempt.obtainedMarks ?? '—'}
                        {attempt.exam?.totalMarks ? ` / ${attempt.exam.totalMarks}` : ''}
                      </td>
                      <td style={{ fontSize: '12.5px' }}>
                        {formatDateTime(attempt.startedAt)}
                      </td>
                      <td style={{ fontSize: '12.5px' }}>
                        {formatDateTime(attempt.submittedAt)}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(attempt.status)}>
                          {attempt.status || 'IN_PROGRESS'}
                        </span>
                      </td>
                      <td>
                        {submitted ? (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '13px' }}
                            onClick={() =>
                              navigate(`/student/results/${attempt.attemptId}`)
                            }
                          >
                            View Result
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '6px 12px', fontSize: '13px' }}
                            onClick={() =>
                              navigate(`/student/exam/${attempt.attemptId}`)
                            }
                          >
                            Resume
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
