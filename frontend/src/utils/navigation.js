import {
  LayoutDashboard, BookOpen, ClipboardCheck, Code2, Trophy, LineChart, User,
  Users, CalendarDays, BarChart3, GraduationCap, ClipboardList,
} from 'lucide-react';

// `phase` marks modules that are not built yet; they route to an honest "planned" page.
export const memberNav = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Courses', to: '/courses', icon: BookOpen },
  { label: 'Quizzes', to: '/quizzes', icon: ClipboardCheck },
  { label: 'Workshops', to: '/workshops', icon: CalendarDays },
  { label: 'Events', to: '/events', icon: CalendarDays },
  { label: 'Challenges', to: '/challenges', icon: Code2, phase: 4 },
  { label: 'Leaderboard', to: '/leaderboard', icon: Trophy, phase: 5 },
  { label: 'My Performance', to: '/performance', icon: LineChart, phase: 5 },
  { label: 'Profile', to: '/profile', icon: User },
];

export const adminNav = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Members', to: '/admin/members', icon: Users },
  { label: 'Courses', to: '/admin/courses', icon: GraduationCap },
  { label: 'Quizzes', to: '/admin/quizzes', icon: ClipboardCheck },
  { label: 'Attendance', to: '/admin/attendance', icon: ClipboardList },
  { label: 'Leaderboard', to: '/admin/leaderboard', icon: Trophy },
  { label: 'Workshops', to: '/admin/workshops', icon: CalendarDays },
  { label: 'Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'My profile', to: '/admin/profile', icon: User },
];

export const homeFor = (user) => (user?.role === 'member' ? '/' : '/admin');
