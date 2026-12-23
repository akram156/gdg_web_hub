import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, ClipboardList, Users } from 'lucide-react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { attendanceCourses, weeklyAttendanceAnalytics } from '../../services/attendanceService';

const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';

export default function Analytics() {
  const [courses, setCourses] = useState(null);
  const [courseId, setCourseId] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    attendanceCourses().then((items) => { setCourses(items); if (items.length) setCourseId(items[0].id); }).catch(() => { setCourses([]); setError('Could not load courses.'); });
  }, []);
  useEffect(() => {
    if (!courseId) { setData(null); return undefined; }
    let active = true;
    setLoading(true); setError(''); setData(null);
    weeklyAttendanceAnalytics(courseId).then((result) => active && setData(result)).catch((e) => active && setError(e.response?.data?.error?.message || 'Could not load weekly attendance.')).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [courseId, reloadKey]);

  const summary = useMemo(() => {
    const weeks = data?.weeks || [];
    const checked = weeks.filter((week) => week.total > 0);
    const totalPresent = checked.reduce((sum, week) => sum + week.present, 0);
    const totalMembers = checked.reduce((sum, week) => sum + week.total, 0);
    return { weeks: weeks.length, attendanceRate: totalMembers ? Math.round((totalPresent / totalMembers) * 100) : 0, present: totalPresent };
  }, [data]);

  return <>
    <PageHeader title="Attendance analysis" description="Compare course attendance week by week." />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    <Card className="mb-6 p-5"><div className="max-w-xl"><Field label="Course"><select className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)} disabled={!courses?.length}><option value="">Choose a course</option>{courses?.map((course) => <option value={course.id} key={course.id}>{course.title}</option>)}</select></Field></div></Card>
    {courses === null || loading ? <Spinner label="Loading attendance analysis" /> : !courses.length ? <Card><EmptyState icon={Users} title="No courses available" description="Create a course and enroll members to start tracking attendance." /></Card> : !data?.weeks.length ? <Card><EmptyState icon={ClipboardList} title="No attendance weeks yet" description="Create course weeks and open their attendance sessions to see weekly results here." /></Card> : <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3"><Card className="p-5"><p className="text-sm text-muted">Attendance weeks</p><p className="mt-2 text-3xl font-semibold">{summary.weeks}</p></Card><Card className="p-5"><p className="text-sm text-muted">Average attendance</p><p className="mt-2 text-3xl font-semibold">{summary.attendanceRate}%</p></Card><Card className="p-5"><p className="text-sm text-muted">Present check-ins</p><p className="mt-2 text-3xl font-semibold">{summary.present}</p></Card></div>
      <Card className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="flex items-center gap-2 font-semibold"><BarChart3 className="h-5 w-5 text-brand" />Attendance by week</h2><p className="mt-1 text-sm text-muted">Present, absent and awaiting check-in for {data.course.title}.</p></div><Button size="sm" variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>Refresh</Button></div>
        <div className="mt-5 h-80 text-muted"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.weeks} margin={{ top: 12, right: 10, left: -16, bottom: 4 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.2)" />
          <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: 'rgba(128,128,128,0.1)' }} formatter={(value, name) => [value, name]} />
          <Legend />
          <Bar dataKey="present" name="Present" fill="#34a853" radius={[5, 5, 0, 0]} />
          <Bar dataKey="absent" name="Absent" fill="#ea4335" radius={[5, 5, 0, 0]} />
          <Bar dataKey="pending" name="Not checked in" fill="#fbbc04" radius={[5, 5, 0, 0]} />
        </BarChart></ResponsiveContainer></div>
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[34rem] text-left text-sm"><thead className="border-b border-line text-xs text-muted"><tr><th className="px-3 py-2 font-medium">Week</th><th className="px-3 py-2 font-medium">Present</th><th className="px-3 py-2 font-medium">Absent</th><th className="px-3 py-2 font-medium">Pending</th><th className="px-3 py-2 font-medium">Attendance</th></tr></thead><tbody className="divide-y divide-line">{data.weeks.map((week) => <tr key={week.id}><td className="px-3 py-3 font-medium">{week.label}</td><td className="px-3 py-3">{week.present}</td><td className="px-3 py-3">{week.absent}</td><td className="px-3 py-3">{week.pending}</td><td className="px-3 py-3">{week.total ? `${week.attendanceRate}%` : '—'}</td></tr>)}</tbody></table></div>
      </Card>
    </>}
  </>;
}
