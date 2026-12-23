import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock3, MapPin, Pencil, Trash2, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { listCourses } from '../../services/courseService';
import { createWorkshop, deleteWorkshop, listWorkshopMentors, listWorkshops, updateWorkshop } from '../../services/workshopService';
import { fullName } from '../../utils/format';

const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';
const toLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const formatTime = (value) => new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export default function Workshops() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [courses, setCourses] = useState(null);
  const [workshops, setWorkshops] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [mentorId, setMentorId] = useState('');
  const [labNumber, setLabNumber] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    const [courseList, workshopList, mentorList] = await Promise.all([listCourses(), listWorkshops(), listWorkshopMentors()]);
    setCourses(courseList); setWorkshops(workshopList); setMentors(mentorList);
    if (!courseId && courseList.length) setCourseId(courseList[0].id);
  };
  useEffect(() => { loadData().catch(() => { setCourses([]); setError('Could not load workshop information.'); }); }, []);
  const workshopByCourse = useMemo(() => new Map(workshops.map((item) => [String(item.course?.id || item.course?._id), item])), [workshops]);
  const selectedWorkshop = workshopByCourse.get(courseId) || null;
  useEffect(() => {
    setScheduledAt(toLocalInput(selectedWorkshop?.scheduledAt));
    setMentorId(String(selectedWorkshop?.mentor?.id || selectedWorkshop?.mentor?._id || ''));
    setLabNumber(selectedWorkshop?.labNumber || '');
  }, [courseId, selectedWorkshop]);

  const submit = async (event) => {
    event.preventDefault(); if (!isAdmin || !courseId) return;
    setBusy(true); setError('');
    try {
      const payload = { scheduledAt: new Date(scheduledAt).toISOString(), mentor: mentorId, labNumber: labNumber.trim() };
      if (selectedWorkshop) await updateWorkshop(selectedWorkshop.id, payload);
      else await createWorkshop({ ...payload, course: courseId });
      await loadData();
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not save the workshop.'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true); setError('');
    try { await deleteWorkshop(deleteTarget.id); setDeleteTarget(null); await loadData(); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not remove the workshop.'); }
    finally { setBusy(false); }
  };

  if (!courses) return <><PageHeader title="Workshops" /><Spinner label="Loading workshops" /></>;
  const selectedCourse = courses.find((course) => course.id === courseId);
  return <>
    <PageHeader title="Workshops" description={isAdmin ? 'Schedule the next workshop for each course and update its details when plans change.' : 'View the upcoming workshop schedule for each course.'} />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    {!courses.length ? <Card><EmptyState icon={CalendarDays} title="No courses available" description="Create a course before scheduling a workshop." /></Card> : <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.85fr)]">
      <Card className="p-5"><div className="mb-4"><h2 className="font-semibold">{isAdmin ? selectedWorkshop ? 'Edit next workshop' : 'Add next workshop' : 'Course workshop'}</h2><p className="mt-1 text-sm text-muted">{selectedCourse?.title || 'Select a course'}</p></div>
        {isAdmin ? <form onSubmit={submit} className="space-y-4">
          <Field label="Course"><select className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)}>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></Field>
          <Field label="Day and time"><input required type="datetime-local" min={toLocalInput(new Date())} className={input} value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></Field>
          <Field label="Mentor"><select required className={input} value={mentorId} onChange={(e) => setMentorId(e.target.value)}><option value="">Choose an active mentor</option>{mentors.map((mentor) => <option key={mentor.id || mentor._id} value={mentor.id || mentor._id}>{fullName(mentor)}</option>)}</select></Field>
          {!mentors.length && <p className="text-xs text-warn">Add or activate a mentor account before assigning a workshop.</p>}
          <Field label="Lab number"><input required maxLength="30" className={input} placeholder="Lab 2" value={labNumber} onChange={(e) => setLabNumber(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2"><Button type="submit" loading={busy} disabled={!mentorId}>{selectedWorkshop ? <><Pencil className="h-4 w-4" /> Save workshop</> : 'Schedule workshop'}</Button>{selectedWorkshop && <Button type="button" variant="danger" disabled={busy} onClick={() => setDeleteTarget(selectedWorkshop)}><Trash2 className="h-4 w-4" /> Remove workshop</Button>}</div>
        </form> : selectedWorkshop ? <div className="space-y-4 text-sm"><p className="flex items-center gap-3"><CalendarDays className="h-5 w-5 text-brand" />{formatTime(selectedWorkshop.scheduledAt)}</p><p className="flex items-center gap-3"><UserRound className="h-5 w-5 text-brand" />{fullName(selectedWorkshop.mentor)}</p><p className="flex items-center gap-3"><MapPin className="h-5 w-5 text-brand" />{selectedWorkshop.labNumber}</p></div> : <p className="text-sm text-muted">No workshop has been scheduled for this course.</p>}
      </Card>
      <section><h2 className="mb-3 font-semibold">Course schedule</h2>{workshops.length ? <div className="space-y-3">{workshops.map((workshop) => <Card key={workshop.id} className="p-4"><div className="flex items-start gap-3"><Avatar user={workshop.mentor} size="sm" /><div className="min-w-0"><p className="font-medium">{workshop.course?.title || 'Course'}</p><p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Clock3 className="h-4 w-4" />{formatTime(workshop.scheduledAt)}</p><p className="mt-1 text-sm text-muted">{fullName(workshop.mentor)} · {workshop.labNumber}</p></div></div></Card>)}</div> : <Card><EmptyState icon={CalendarDays} title="No workshops scheduled" description={isAdmin ? 'Choose a course and add its next workshop.' : 'Upcoming course workshops will appear here.'} /></Card>}</section>
    </div>}
    <ConfirmDialog open={Boolean(deleteTarget)} title="Remove workshop?" message={`The workshop for “${selectedCourse?.title || 'this course'}” will be removed from the member schedule.`} confirmLabel="Remove workshop" tone="danger" loading={busy} onConfirm={remove} onCancel={() => !busy && setDeleteTarget(null)} />
  </>;
}
