import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute, { getDefaultRouteForRole } from './components/common/ProtectedRoute';
import AppLayout from './components/common/AppLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminSubjectsPage from './pages/admin/AdminSubjectsPage';

import QuestionBankPage from './pages/teacher/QuestionBankPage';
import ExamManagePage from './pages/teacher/ExamManagePage';
import LiveMonitorPage from './pages/teacher/LiveMonitorPage';
import ExamResultsPage from './pages/teacher/ExamResultsPage';

import JoinExamPage from './pages/student/JoinExamPage';
import TakeExamPage from './pages/student/TakeExamPage';
import AttemptResultPage from './pages/student/AttemptResultPage';
import AttemptHistoryPage from './pages/student/AttemptHistoryPage';

function LayoutWrapper() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<LayoutWrapper />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/subjects" element={<AdminSubjectsPage />} />
            </Route>
          </Route>

          {/* Teacher & Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
            <Route element={<LayoutWrapper />}>
              <Route path="/teacher/questions" element={<QuestionBankPage />} />
              <Route path="/teacher/exams" element={<ExamManagePage />} />
              <Route path="/teacher/exams/:examId/monitor" element={<LiveMonitorPage />} />
              <Route path="/teacher/exams/:examId/results" element={<ExamResultsPage />} />
            </Route>
          </Route>

          {/* Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<LayoutWrapper />}>
              <Route path="/student/join" element={<JoinExamPage />} />
              <Route path="/student/history" element={<AttemptHistoryPage />} />
              <Route path="/student/attempts/:attemptId/take" element={<TakeExamPage />} />
              <Route path="/student/attempts/:attemptId/result" element={<AttemptResultPage />} />
            </Route>
          </Route>

          <Route path="/" element={<RootRedirect />} />
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
