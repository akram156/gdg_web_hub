import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './routes/guards';
import AuthLayout from './layouts/AuthLayout';
import MemberLayout from './layouts/MemberLayout';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Dashboard from './pages/member/Dashboard';
import Courses from './pages/member/Courses';
import CourseDetail from './pages/member/CourseDetail';
import AdminCourses from './pages/admin/Courses';
import AdminQuizzes from './pages/admin/Quizzes';
import AdminQuizSession from './pages/admin/QuizSession';
import MemberQuizzes from './pages/member/Quizzes';
import MemberQuizSession from './pages/member/QuizSession';
import JoinQuiz from './pages/member/JoinQuiz';
import AttendanceCheckIn from './pages/member/AttendanceCheckIn';
import AdminAttendance from './pages/admin/Attendance';
import AdminWorkshops from './pages/admin/Workshops';
import MemberWorkshops from './pages/member/Workshops';
import AdminEvents from './pages/admin/Events';
import MemberEvents from './pages/member/Events';
import Profile from './pages/Profile';
import Spinner from './components/common/Spinner';
import Members from './pages/admin/Members';
import ComingSoon from './pages/ComingSoon';
import NotFound from './pages/NotFound';
import { adminNav, memberNav } from './utils/navigation';

// Overview pulls in the charting library, so it loads on demand.
const Overview = lazy(() => import('./pages/admin/Overview'));
const AdminAnalytics = lazy(() => import('./pages/admin/Analytics'));
const AdminLeaderboard = lazy(() => import('./pages/admin/Leaderboard'));

const planned = (items) =>
  items
    .filter((i) => i.phase)
    .map((i) => <Route key={i.to} path={i.to} element={<ComingSoon title={i.label} phase={i.phase} />} />);

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>
      </Route>

      {/* Members */}
      <Route element={<ProtectedRoute roles={['member']} />}>
        <Route element={<MemberLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/resources" element={<Navigate to="/courses" replace />} />
          <Route path="/join/:code" element={<JoinQuiz />} />
          <Route path="/quizzes" element={<MemberQuizzes />} />
          <Route path="/quizzes/session/:code" element={<MemberQuizSession />} />
          <Route path="/workshops" element={<MemberWorkshops />} />
          <Route path="/events" element={<MemberEvents />} />
          <Route path="/attendance/check-in/:code" element={<AttendanceCheckIn />} />
          {planned(memberNav)}
        </Route>
      </Route>

      {/* Admins and mentors. The API enforces what each role may actually do. */}
      <Route element={<ProtectedRoute roles={['admin', 'mentor']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Suspense fallback={<Spinner label="Loading overview" />}><Overview /></Suspense>} />
          <Route path="/admin/members" element={<Members />} />
          <Route path="/admin/courses" element={<AdminCourses />} />
          <Route path="/admin/quizzes" element={<AdminQuizzes />} />
          <Route path="/admin/quizzes/session/:code" element={<AdminQuizSession />} />
          <Route path="/admin/attendance" element={<AdminAttendance />} />
          <Route path="/admin/leaderboard" element={<Suspense fallback={<Spinner label="Loading leaderboard" />}><AdminLeaderboard /></Suspense>} />
          <Route path="/admin/workshops" element={<AdminWorkshops />} />
          <Route path="/admin/events" element={<AdminEvents />} />
          <Route path="/admin/analytics" element={<Suspense fallback={<Spinner label="Loading analytics" />}><AdminAnalytics /></Suspense>} />
          <Route path="/admin/profile" element={<Profile />} />
          {planned(adminNav.filter((i) => !i.roles))}
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<AdminLayout />}>{planned(adminNav.filter((i) => i.roles))}</Route>
      </Route>

      <Route path="/index.html" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
