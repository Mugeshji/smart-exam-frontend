import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
} from 'lucide-react';
import { answerApi } from '../../api/answerApi';
import { attemptApi } from '../../api/attemptApi';
import { examQuestionApi } from '../../api/examQuestionApi';
import AppLayout from '../../components/AppLayout';
import './TakeExamPage.css';

function formatTimer(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TakeExamPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [savingStatus, setSavingStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const autoSubmittedRef = useRef(false);
  const pendingSavesRef = useRef(new Set());

  const handleSubmitExam = useCallback(
    async (skipConfirm = false) => {
      if (submitting) return;
      if (!skipConfirm) {
        const unanswered = questions.length - Object.keys(selectedAnswers).length;
        const msg =
          unanswered > 0
            ? `You still have ${unanswered} unanswered question(s). Submit exam anyway?`
            : 'Are you sure you want to submit your exam?';
        if (!window.confirm(msg)) return;
      }

      setSubmitting(true);
      setError('');
      try {
        if (pendingSavesRef.current.size > 0) {
          await Promise.allSettled(Array.from(pendingSavesRef.current));
        }
        const marksRes = await answerApi.calculateObtainedMarks(attemptId);
        const obtainedMarks = Number(marksRes.data ?? 0);
        await attemptApi.submitExam(attemptId, obtainedMarks);
        localStorage.removeItem(`exam_end_${attemptId}`);
        navigate(`/student/results/${attemptId}`, { replace: true });
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Failed to submit exam. Please try again.'
        );
        setSubmitting(false);
      }
    },
    [attemptId, navigate, questions.length, selectedAnswers, submitting]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setError('');
      try {
        const attemptRes = await attemptApi.getAttemptById(attemptId);
        if (!active) return;

        const attemptData = attemptRes.data;
        const status = String(attemptData.status || '').toUpperCase();
        if (
          attemptData.submittedAt ||
          status === 'SUBMITTED' ||
          status === 'COMPLETED'
        ) {
          navigate(`/student/results/${attemptId}`, { replace: true });
          return;
        }

        const [questionsRes, savedAnswersRes] = await Promise.all([
          examQuestionApi.getByExam(attemptData.exam.examId),
          answerApi.getAnswersByAttempt(attemptId),
        ]);
        if (!active) return;

        setAttempt(attemptData);
        setQuestions(Array.isArray(questionsRes.data) ? questionsRes.data : []);

        const initialMap = {};
        if (Array.isArray(savedAnswersRes.data)) {
          for (const ans of savedAnswersRes.data) {
            const qId = ans.question?.questionId;
            if (qId != null && ans.selectedOption) {
              initialMap[qId] = ans.selectedOption;
            }
          }
        }
        setSelectedAnswers(initialMap);

        const durationMins = Number(attemptData.exam?.duration || 30);
        const storageKey = `exam_end_${attemptId}`;
        let endMs = Number(localStorage.getItem(storageKey));
        if (!endMs || Number.isNaN(endMs)) {
          endMs = Date.now() + durationMins * 60 * 1000;
          localStorage.setItem(storageKey, String(endMs));
        }
        const remaining = Math.max(1, Math.floor((endMs - Date.now()) / 1000));
        setSecondsLeft(remaining);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load exam session.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [attemptId, navigate]);

  useEffect(() => {
    if (secondsLeft === null || loading) return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmitExam(true);
      }
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, loading, handleSubmitExam]);

  const handleSelectOption = async (questionId, optionLetter) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionLetter }));
    setSavingStatus('Saving...');
    setError('');

    const savePromise = answerApi.saveAnswer({
      attemptId: Number(attemptId),
      questionId,
      selectedOption: optionLetter,
    });
    pendingSavesRef.current.add(savePromise);

    try {
      await savePromise;
      setSavingStatus('Answer saved');
    } catch (err) {
      setSavingStatus('Could not save answer');
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to save your selected answer.'
      );
    } finally {
      pendingSavesRef.current.delete(savePromise);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="card empty-state">Loading exam session...</div>
      </AppLayout>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(selectedAnswers).length;
  const assignedTotalMarks = questions.reduce(
    (sum, q) => sum + (Number(q.marks) || 0),
    0
  );
  const displayTotalMarks =
    assignedTotalMarks > 0 ? assignedTotalMarks : attempt?.exam?.totalMarks;

  return (
    <AppLayout>
      <div className="exam-header-bar">
        <div>
          <h1 style={{ fontSize: '22px' }}>
            {attempt?.exam?.examTitle || `Exam #${attempt?.exam?.examId}`}
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
            {attempt?.exam?.subject} &bull; Total Marks: {attempt?.exam?.totalMarks}
            {attempt?.exam?.subject} &bull; Total Marks: {displayTotalMarks}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {savingStatus && (
            <span
              style={{
                fontSize: '13px',
                color: 'var(--color-text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <CheckCircle2 size={15} color="var(--color-success)" />
              {savingStatus}
            </span>
          )}
          <div className={`timer-pill ${secondsLeft <= 120 ? 'warning' : ''}`}>
            <Clock size={17} />
            <span>{formatTimer(secondsLeft ?? 0)}</span>
          </div>
        </div>
      </div>

      {error && <div className="banner-error">{error}</div>}

      {questions.length === 0 ? (
        <div className="card empty-state">
          <p>No questions have been assigned to this exam yet.</p>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginTop: '14px' }}
            onClick={() => navigate('/student')}
          >
            Back to Dashboard
          </button>
        </div>
      ) : (
        <div className="exam-runner-grid">
          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
              }}
            >
              <span className="badge badge-info">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                {answeredCount} / {questions.length} answered
              </span>
            </div>

            <h2 style={{ fontSize: '18px', lineHeight: 1.45 }}>
              {currentQuestion.question}
            </h2>

            <div className="option-list">
              {[
                { key: 'A', text: currentQuestion.optionA },
                { key: 'B', text: currentQuestion.optionB },
                { key: 'C', text: currentQuestion.optionC },
                { key: 'D', text: currentQuestion.optionD },
              ].map((opt) => {
                const isSelected =
                  selectedAnswers[currentQuestion.questionId] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`option-item ${isSelected ? 'selected' : ''}`}
                    onClick={() =>
                      handleSelectOption(currentQuestion.questionId, opt.key)
                    }
                  >
                    <span className="option-letter">{opt.key}</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '12px',
                borderTop: '1px solid var(--color-border)',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={() => handleSubmitExam(false)}
                >
                  <Send size={15} />
                  {submitting ? 'Submitting...' : 'Submit Exam'}
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '15px' }}>Question Navigator</h3>
            <p
              style={{
                fontSize: '12.5px',
                color: 'var(--color-text-muted)',
                marginTop: '4px',
              }}
            >
              Jump to any question
            </p>

            <div className="question-nav-grid">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(selectedAnswers[q.questionId]);
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    className={`q-nav-btn ${isCurrent ? 'current' : ''} ${!isCurrent && isAnswered ? 'answered' : ''
                      }`}
                    onClick={() => setCurrentIndex(idx)}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '20px' }}
              disabled={submitting}
              onClick={() => handleSubmitExam(false)}
            >
              <Send size={15} />
              {submitting ? 'Submitting...' : 'Finish & Submit'}
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
