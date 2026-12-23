import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, Check, Circle, ExternalLink, FileText } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { enrollCourse, getCourse, setLessonBookmark, setLessonProgress } from '../../services/courseService';

export default function CourseDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reload = () => getCourse(id).then((result) => { setError(''); setData(result); setActive((current) => result.lessons.find((item) => item.id === current?.id) || result.lessons[0] || null); }).catch(() => setError('Could not load this course.'));
  useEffect(() => { reload(); }, [id]);
  if (!data) return <><PageHeader title="Course" /><Spinner label="Loading course" />{error && <p role="alert" className="text-sm text-danger">{error}</p>}</>;
  const course = data.course;
  const toggleProgress = async () => {
    setBusy(true); setError('');
    try { await setLessonProgress(id, active.id, !active.completed); await reload(); }
    catch { setError('Save your progress after enrolling in this course.'); }
    finally { setBusy(false); }
  };
  const toggleBookmark = async () => {
    setBusy(true); setError('');
    try { await setLessonBookmark(id, active.id, !active.bookmarked); await reload(); }
    catch { setError('Enroll in this course to bookmark lessons.'); }
    finally { setBusy(false); }
  };
  const enroll = async () => { setBusy(true); try { await enrollCourse(id); await reload(); } catch { setError('Could not enroll in this course.'); } finally { setBusy(false); } };
  return <>
    <PageHeader title={course.title} description={course.description} actions={!data.enrolled && <Button loading={busy} onClick={enroll}>Enroll in course</Button>} />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    {course.thumbnail && <img src={course.thumbnail} alt="" className="mb-6 h-48 w-full rounded-card object-cover sm:h-64" />}
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-5">
        {active ? <Card className="p-5 sm:p-7"><p className="text-xs font-medium uppercase tracking-wide text-muted">Lesson {active.position + 1}</p><h2 className="mt-2 text-xl font-semibold">{active.title}</h2>{active.description && <p className="mt-2 text-sm text-muted">{active.description}</p>}
          {active.videoUrl && <div className="mt-5 aspect-video overflow-hidden rounded-xl bg-sunken"><iframe title={`${active.title} video`} src={active.videoUrl} className="h-full w-full" allowFullScreen /></div>}
          {active.content && <div className="mt-5 whitespace-pre-wrap text-sm leading-7">{active.content}</div>}
          {data.enrolled && <div className="mt-6 flex flex-wrap gap-3"><Button loading={busy} onClick={toggleProgress}>{active.completed ? <><Check className="h-4 w-4" /> Mark incomplete</> : 'Mark lesson complete'}</Button><Button variant="secondary" disabled={busy} onClick={toggleBookmark}><Bookmark className="h-4 w-4" />{active.bookmarked ? 'Remove bookmark' : 'Bookmark'}</Button></div>}
        </Card> : <Card className="p-8 text-center text-sm text-muted">No lessons have been added to this course yet.</Card>}
        {active?.quiz && <Card className="flex flex-wrap items-center justify-between gap-3 border-brand/40 p-5"><div><p className="text-xs font-medium uppercase tracking-wide text-muted">Lesson quiz</p><h3 className="mt-1 font-semibold">{active.quiz.title}</h3><p className="mt-1 text-sm text-muted">{Math.ceil(active.quiz.durationSeconds / 60)} minute time limit</p></div><Link to="/quizzes" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink">Find live session</Link></Card>}
        {active && <Card className="p-5"><h3 className="font-semibold">Lesson resources</h3>{active.resources?.length ? <ul className="mt-3 divide-y divide-line">{active.resources.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><span className="flex min-w-0 items-center gap-2 text-sm"><FileText className="h-4 w-4 shrink-0 text-muted" />{r.title}</span><a href={r.url} target="_blank" rel="noreferrer" className="shrink-0 text-sm text-brand hover:underline">View PDF <ExternalLink className="inline h-3 w-3" /></a></li>)}</ul> : <p className="mt-2 text-sm text-muted">No files attached to this lesson yet.</p>}</Card>}
        {data.resources.length > 0 && <Card className="p-5"><h3 className="font-semibold">Course resources</h3><ul className="mt-3 divide-y divide-line">{data.resources.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><span className="flex min-w-0 items-center gap-2 text-sm"><FileText className="h-4 w-4 shrink-0 text-muted" />{r.title}</span><a href={r.url} target="_blank" rel="noreferrer" className="shrink-0 text-sm text-brand hover:underline">View file <ExternalLink className="inline h-3 w-3" /></a></li>)}</ul></Card>}
      </div>
      <Card className="h-fit p-4"><h3 className="px-2 font-semibold">Lessons <span className="text-sm font-normal text-muted">({data.lessons.length})</span></h3><div className="mt-3 space-y-1">{data.lessons.map((lesson) => <button key={lesson.id} onClick={() => setActive(lesson)} className={`flex w-full items-start gap-3 rounded-lg p-3 text-left hover:bg-sunken ${active?.id === lesson.id ? 'bg-brand-soft' : ''}`}><span className="mt-0.5 text-brand">{lesson.completed ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}</span><span className="min-w-0"><span className="block text-sm font-medium">{lesson.position + 1}. {lesson.title}</span>{lesson.bookmarked && <span className="mt-1 block text-xs text-muted">Bookmarked</span>}</span></button>)}</div></Card>
    </div>
  </>;
}
