import { useEffect, useState } from 'react';
import { Check, ClipboardList, Plus, Radio } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { attendanceCourses, attendanceWeeks, attendanceRoster, createAttendanceWeek, openAttendance, closeAttendance, editAttendance } from '../../services/attendanceService';

const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';

export default function Attendance() {
  const [courses, setCourses] = useState(null);
  const [courseId, setCourseId] = useState('');
  const [weekData, setWeekData] = useState(null);
  const [weekId, setWeekId] = useState('');
  const [roster, setRoster] = useState(null);
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const reloadWeeks = async (id = courseId) => { if (!id) return; const data = await attendanceWeeks(id); setWeekData(data); };
  const reloadRoster = async (id = weekId) => { if (!id) return; setRoster(await attendanceRoster(id)); };

  useEffect(() => { attendanceCourses().then((items) => { setCourses(items); if (items.length) setCourseId(items[0].id); }).catch(() => setError('Could not load courses.')); }, []);
  useEffect(() => { if (!courseId) return; setWeekId(''); setRoster(null); setError(''); reloadWeeks(courseId).catch(() => setError('Could not load attendance weeks.')); }, [courseId]);
  useEffect(() => { if (weekId) reloadRoster(weekId).catch(() => setError('Could not load the member roster.')); }, [weekId]);
  useEffect(() => {
    if (!weekId || roster?.session?.status !== 'active') return undefined;
    const timer = window.setInterval(() => reloadRoster().catch(() => {}), 3000);
    return () => window.clearInterval(timer);
  }, [weekId, roster?.session?.status]);

  const run = async (action) => { setBusy(true); setError(''); try { await action(); } catch (e) { setError(e.response?.data?.error?.message || 'Attendance update failed.'); } finally { setBusy(false); } };
  const addWeek = (event) => { event.preventDefault(); run(async () => { const week = await createAttendanceWeek(courseId, label); setLabel(''); await reloadWeeks(); setWeekId(String(week._id || week.id)); }); };
  const start = () => run(async () => { await openAttendance(weekId); await Promise.all([reloadRoster(), reloadWeeks()]); });
  const close = () => run(async () => { await closeAttendance(weekId); await Promise.all([reloadRoster(), reloadWeeks()]); });
  const setStatus = (memberId, status) => run(async () => { await editAttendance(weekId, memberId, status); await Promise.all([reloadRoster(), reloadWeeks()]); });

  return <>
    <PageHeader title="Attendance" description="Create a course week before opening its QR check-in. Scans mark members present; closing the session marks the rest absent." />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    {!courses ? <Spinner label="Loading courses" /> : !courses.length ? <Card><EmptyState icon={ClipboardList} title="No courses yet" description="Create a course and enroll members before taking attendance." /></Card> : <div className="space-y-5">
      <Card className="grid gap-4 p-5 md:grid-cols-2"><Field label="Course"><select className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)}>{courses.map((course) => <option value={course.id} key={course.id}>{course.title} · {course.enrolledCount} enrolled</option>)}</select></Field>
        <form onSubmit={addWeek} className="flex items-end gap-2"><div className="min-w-0 flex-1"><Field label="Create attendance week"><input required maxLength="80" className={input} placeholder="Week 1" value={label} onChange={(e) => setLabel(e.target.value)} /></Field></div><Button type="submit" disabled={busy}><Plus className="h-4 w-4" /> Create week</Button></form>
      </Card>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="overflow-hidden"><div className="border-b border-line p-4"><h2 className="font-semibold">Weeks and enrolled members</h2><p className="mt-1 text-sm text-muted">Select a week to see this course’s roster and attendance.</p></div>
          {!weekData ? <Spinner label="Loading weeks" /> : !weekData.weeks.length ? <EmptyState icon={ClipboardList} title="No weeks created" description="Create a week before you can share an attendance QR code." /> : <div className="divide-y divide-line">{weekData.weeks.map((week) => <button key={week.id} onClick={() => setWeekId(week.id)} className={`flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-sunken ${weekId === week.id ? 'bg-brand-soft' : ''}`}><span><span className="block font-medium">{week.label}</span><span className="mt-1 block text-xs text-muted">{week.presentCount} present · {week.absentCount} absent{week.session?.status === 'active' ? ' · check-in open' : week.session ? ' · closed' : ''}</span></span><span className="text-xs text-brand">{weekId === week.id ? 'Selected' : 'View roster'}</span></button>)}</div>}
        </Card>
        <Card className="p-5">{!weekId || !roster ? <EmptyState icon={Radio} title="Select a week" description="Choose a week to open check-in or edit its roster." /> : <>
          <h2 className="font-semibold">{roster.week.label}</h2><p className="mt-1 text-sm text-muted">{roster.week.course.title}</p>
          {!roster.session && <Button className="mt-5 w-full" loading={busy} onClick={start} disabled={!roster.members.length}>Share attendance QR</Button>}
          {roster.session?.status === 'active' && <><p className="mt-4 flex items-center gap-2 text-sm font-medium text-ok"><Radio className="h-4 w-4" /> Check-in is open</p><div className="mt-4 flex justify-center rounded-xl bg-white p-3"><QRCodeSVG value={`${window.location.origin}/attendance/check-in/${roster.session.code}`} size={180} includeMargin /></div><p className="mt-3 text-center font-mono text-lg font-bold tracking-widest">{roster.session.code}</p><Button variant="danger" className="mt-4 w-full" loading={busy} onClick={close}>Close and mark absences</Button></>}
          {roster.session?.status === 'closed' && <p className="mt-4 rounded-lg bg-sunken p-3 text-sm">Attendance is closed. Use the roster below to correct any record.</p>}
        </>}</Card>
      </div>
      {roster && <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4"><div><h2 className="font-semibold">{roster.week.label} roster</h2><p className="mt-1 text-sm text-muted">{roster.members.length} enrolled members</p></div><span className="text-sm text-muted">{roster.members.filter((m) => m.attendance?.status === 'present').length} present · {roster.members.filter((m) => m.attendance?.status === 'absent').length} absent</span></div>
        {!roster.members.length ? <EmptyState icon={ClipboardList} title="No enrolled members" description="Members appear here after they enroll in this course." /> : <ul className="divide-y divide-line">{roster.members.map((member) => { const status = member.attendance?.status || 'pending'; return <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-medium">{member.firstName} {member.lastName}</p><p className="text-xs text-muted">{member.email}</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status === 'present' ? 'bg-ok-soft text-ok' : status === 'absent' ? 'bg-danger-soft text-danger' : 'bg-sunken text-muted'}`}>{status === 'pending' ? 'Not checked in' : status}</span><select aria-label={`Attendance for ${member.firstName} ${member.lastName}`} disabled={busy || status === 'pending'} className="h-9 rounded-lg border border-line bg-bg px-2 text-sm" value={status === 'pending' ? 'pending' : status} onChange={(e) => setStatus(member.id, e.target.value)}><option value="pending" disabled>Pending</option><option value="present">Present</option><option value="absent">Absent</option></select></div></li>; })}</ul>}
      </Card>}
    </div>}
  </>;
}
