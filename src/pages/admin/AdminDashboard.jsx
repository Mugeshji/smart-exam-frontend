import { useCallback, useEffect, useState } from 'react';
import { BookOpen, ClipboardList, HelpCircle, RefreshCw } from 'lucide-react';
import { attemptApi } from '../../api/attemptApi';
import { examApi } from '../../api/examApi';
import { questionApi } from '../../api/questionApi';
import AppLayout from '../../components/AppLayout';
import AdminAttemptsTab from './AdminAttemptsTab';
import AdminExamsTab from './AdminExamsTab';
import AdminQuestionsTab from './AdminQuestionsTab';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('exams');
  const [exams, setExams] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [examsRes, questionsRes, attemptsRes] = await Promise.all([
        examApi.getAllExams(),
        questionApi.getAllQuestions(),
        attemptApi.getAllAttempts(),
      ]);
      setExams(Array.isArray(examsRes.data) ? examsRes.data : []);
      setQuestions(Array.isArray(questionsRes.data) ? questionsRes.data : []);
      setAttempts(Array.isArray(attemptsRes.data) ? attemptsRes.data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load dashboard data. Please ensure the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage exams, question bank, and student attempts</p>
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
            <div className="stat-label">Total Exams</div>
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
            <HelpCircle size={22} />
          </div>
          <div>
            <div className="stat-value">{questions.length}</div>
            <div className="stat-label">Question Bank</div>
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
            <ClipboardList size={22} />
          </div>
          <div>
            <div className="stat-value">{attempts.length}</div>
            <div className="stat-label">Student Attempts</div>
          </div>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'exams' ? 'active' : ''}`}
          onClick={() => setActiveTab('exams')}
        >
          <BookOpen size={16} />
          Exams ({exams.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'questions' ? 'active' : ''}`}
          onClick={() => setActiveTab('questions')}
        >
          <HelpCircle size={16} />
          Questions ({questions.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'attempts' ? 'active' : ''}`}
          onClick={() => setActiveTab('attempts')}
        >
          <ClipboardList size={16} />
          Attempts ({attempts.length})
        </button>
      </div>

      {activeTab === 'exams' && <AdminExamsTab exams={exams} onRefresh={loadData} />}
      {activeTab === 'questions' && (
        <AdminQuestionsTab questions={questions} onRefresh={loadData} />
      )}
      {activeTab === 'attempts' && (
        <AdminAttemptsTab attempts={attempts} onRefresh={loadData} />
      )}
    </AppLayout>
  );
}
