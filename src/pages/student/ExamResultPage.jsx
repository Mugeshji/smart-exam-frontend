import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2, XCircle } from 'lucide-react';
import { answerApi } from '../../api/answerApi';
import { attemptApi } from '../../api/attemptApi';
import { examQuestionApi } from '../../api/examQuestionApi';
import AppLayout, {
  formatDateTime,
  getStatusBadgeClass,
} from '../../components/AppLayout';

export default function ExamResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [assignedTotalMarks, setAssignedTotalMarks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadResult() {
      setLoading(true);
      setError('');
      try {
        const [attemptRes, answersRes] = await Promise.all([
          attemptApi.getAttemptById(attemptId),
          answerApi.getAnswersByAttempt(attemptId),
        ]);
        if (!active) return;
        const attemptData = attemptRes.data;
        setAttempt(attemptData);
        setAnswers(Array.isArray(answersRes.data) ? answersRes.data : []);

        if (attemptData?.exam?.examId) {
          try {
            const eqRes = await examQuestionApi.getByExam(attemptData.exam.examId);
            if (active && Array.isArray(eqRes.data)) {
              const total = eqRes.data.reduce(
                (sum, q) => sum + (Number(q.marks) || 0),
                0
              );
              setAssignedTotalMarks(total);
            }
          } catch {
            // Fallback to attempt.exam.totalMarks
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load exam result.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="card empty-state">Loading exam result...</div>
      </AppLayout>
    );
  }

  const totalMarks =
    assignedTotalMarks > 0 ? assignedTotalMarks : (attempt?.exam?.totalMarks || 0);
  const obtainedMarks = attempt?.obtainedMarks ?? 0;
  const percentage =
    totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const incorrectCount = answers.length - correctCount;

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginBottom: '12px', padding: '7px 12px', fontSize: '13px' }}
            onClick={() => navigate('/student')}
          >
            <ArrowLeft size={15} />
            Back to Dashboard
          </button>
          <h1>{attempt?.exam?.examTitle || 'Exam Result'}</h1>
          <p>
            {attempt?.exam?.subject} &bull; Submitted{' '}
            {formatDateTime(attempt?.submittedAt)}
          </p>
        </div>

        <span className={getStatusBadgeClass(attempt?.status)}>
          {attempt?.status || 'SUBMITTED'}
        </span>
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
            <Award size={22} />
          </div>
          <div>
            <div className="stat-value">
              {obtainedMarks} {totalMarks ? `/ ${totalMarks}` : ''}
            </div>
            <div className="stat-label">
              Score {totalMarks ? `(${percentage}%)` : ''}
            </div>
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
            <div className="stat-value">{correctCount}</div>
            <div className="stat-label">Correct Answers</div>
          </div>
        </div>

        <div className="stat-card">
          <div
            className="stat-icon"
            style={{
              backgroundColor: 'var(--color-danger-bg)',
              color: 'var(--color-danger)',
            }}
          >
            <XCircle size={22} />
          </div>
          <div>
            <div className="stat-value">{incorrectCount}</div>
            <div className="stat-label">Incorrect Answers</div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '18px', marginBottom: '14px' }}>Answer Breakdown</h2>
      <div className="table-wrapper">
        {answers.length === 0 ? (
          <div className="empty-state">No recorded answers for this attempt.</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Question</th>
                <th>Your Answer</th>
                <th>Result</th>
                <th>Marks Awarded</th>
              </tr>
            </thead>
            <tbody>
              {answers.map((ans, index) => (
                <tr key={ans.studentAnswerId}>
                  <td>{index + 1}</td>
                  <td style={{ fontWeight: 500 }}>
                    {ans.question?.question || `Question #${ans.question?.questionId}`}
                  </td>
                  <td>
                    <span className="badge badge-info">
                      Option {ans.selectedOption || '—'}
                    </span>
                  </td>
                  <td>
                    {ans.isCorrect ? (
                      <span className="badge badge-success">Correct</span>
                    ) : (
                      <span className="badge badge-danger">Incorrect</span>
                    )}
                  </td>
                  <td style={{ fontWeight: 600 }}>{ans.marksAwarded ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AppLayout>
  );
}
