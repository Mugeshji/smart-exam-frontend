import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { normalizeRole, useAuth } from '../context/AuthContext';
import AdminDashboard from '../pages/admin/AdminDashboard';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ExamResultPage from '../pages/student/ExamResultPage';
import StudentDashboard from '../pages/student/StudentDashboard';
import TakeExamPage from '../pages/student/TakeExamPage';
import ProtectedRoute from './ProtectedRoute';

function RootRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const role = normalizeRole(user.role);
  return <Navigate to={role === 'ADMIN' ? '/admin' : '/student'} replace />;
}

function PublicOnlyRoute({ children }) {
  const { user } = useAuth();

  if (user) {
    const role = normalizeRole(user.role);
    return <Navigate to={role === 'ADMIN' ? '/admin' : '/student'} replace />;
  }

  return children;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />

        <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/exam/:attemptId" element={<TakeExamPage />} />
          <Route
            path="/student/results/:attemptId"
            element={<ExamResultPage />}
          />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
