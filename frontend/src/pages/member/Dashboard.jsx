import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useEffect, useState } from 'react';
import Card from '../../components/common/Card';
import Badge, { statusTone } from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import { capitalize, formatDate } from '../../utils/format';
import { myAttendance } from '../../services/attendanceService';
import { listQuizzes } from '../../services/quizService';

export default function Dashboard() {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState(null);
  const [scores, setScores] = useState([]);
  useEffect(() => { myAttendance().then(setAttendance).catch(() => setAttendance({ totalAbsences: 0, courses: [], recent: [] })); listQuizzes().then((data) => setScores(data.results || [])).catch(() => setScores([])); }, []);
  return (
    <>
      <PageHeader title={`Welcome, ${user.firstName}`} description="Your learning space for the web development department." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <h2 className="text-base font-semibold">Your account</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between"><dt className="text-muted">Status</dt><dd><Badge tone={statusTone[user.status]}>{capitalize(user.status)}</Badge></dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Learning level</dt><dd>{capitalize(user.learningLevel)}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Member since</dt><dd>{formatDate(user.joinedAt)}</dd></div>
          </dl>
          <Link to="/profile" className="mt-5 inline-block text-sm font-medium text-brand hover:underline">Edit profile</Link>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-base font-semibold">Your learning activity</h2><p className="mt-1 text-sm text-muted">Attendance and quiz scores from your courses.</p></div><div className="rounded-xl bg-danger-soft px-4 py-3 text-center"><p className="text-2xl font-bold text-danger">{attendance?.totalAbsences ?? '—'}</p><p className="text-xs text-muted">Absences</p></div></div>
          {attendance?.courses?.length ? <ul className="mt-5 divide-y divide-line">{attendance.courses.map((item) => <li key={item.courseId} className="flex justify-between gap-3 py-3 text-sm"><span>{item.courseTitle}</span><span className="font-medium">{item.absences} absent</span></li>)}</ul> : <EmptyState icon={Activity} title="No absences recorded" description="Your attendance history will appear here after weekly check-ins." />}
          {attendance?.recent?.length > 0 && <div className="mt-5 border-t border-line pt-4"><h3 className="text-sm font-semibold">Recent attendance</h3><ul className="mt-2 space-y-2">{attendance.recent.map((item, i) => <li key={`${item.courseTitle}-${item.week}-${i}`} className="flex justify-between gap-3 text-sm"><span className="text-muted">{item.courseTitle} · {item.week}</span><span className={item.status === 'present' ? 'text-ok' : item.status === 'absent' ? 'text-danger' : 'text-muted'}>{item.status}</span></li>)}</ul></div>}
          {scores.length > 0 && <div className="mt-5 border-t border-line pt-4"><h3 className="text-sm font-semibold">Recent quiz scores</h3><ul className="mt-2 space-y-2">{scores.slice(0, 5).map((item) => <li key={`${item.sessionCode}-${item.submittedAt}`} className="flex justify-between gap-3 text-sm"><span className="truncate text-muted">{item.quiz?.title || 'Quiz'}</span><span className="font-semibold">{item.score}%</span></li>)}</ul></div>}
        </Card>
      </div>
    </>
  );
}
