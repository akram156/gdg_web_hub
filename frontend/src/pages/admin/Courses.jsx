import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, FileText, Plus, Trash2, Upload } from 'lucide-react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { addResource, createCourse, createLesson, deleteLesson, getCourse, listCourses, updateCourse, uploadToCloudinary } from '../../services/courseService';

const blank = { title: '', slug: '', description: '', level: 'beginner', status: 'draft', thumbnail: null };
const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';
const initialLesson = { title: '', description: '', videoUrl: '', content: '' };

export default function Courses() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [courses, setCourses] = useState(null);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState('');
  const [editor, setEditor] = useState(null);
  const [courseName, setCourseName] = useState('');
  const [lesson, setLesson] = useState(initialLesson);
  const [resource, setResource] = useState({ title: '', file: null, lessonId: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const refresh = () => listCourses().then(setCourses).catch(() => setError('Could not load courses.'));
  const loadEditor = (id) => getCourse(id).then((result) => { setEditor(result); setCourseName(result.course.title); });
  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    if (!selected) { setEditor(null); return; }
    setEditor(null);
    loadEditor(selected).catch(() => setError('Could not load course content.'));
  }, [selected]);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await createCourse(form); setForm(blank); await refresh(); }
    catch (e) { setError(e.response?.data?.error?.message || e.message || 'Could not create course.'); }
    finally { setBusy(false); }
  };
  const uploadThumb = async (file) => {
    if (!file) return; setBusy(true); setError('');
    try { set('thumbnail', await uploadToCloudinary(file, 'thumbnail')); }
    catch (e) { setError(e.response?.data?.error?.message || e.message || 'Thumbnail upload failed.'); }
    finally { setBusy(false); }
  };
  const publish = async (course) => {
    setBusy(true); setError('');
    try { await updateCourse(course.id, { status: course.status === 'published' ? 'draft' : 'published' }); await refresh(); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not update course.'); }
    finally { setBusy(false); }
  };
  const saveCourseName = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await updateCourse(selected, { title: courseName }); await Promise.all([refresh(), loadEditor(selected)]); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not update course name.'); }
    finally { setBusy(false); }
  };
  const addLesson = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await createLesson(selected, { ...lesson, position: editor.lessons.length, videoUrl: lesson.videoUrl || null });
      setLesson(initialLesson); await Promise.all([refresh(), loadEditor(selected)]);
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not add lesson.'); }
    finally { setBusy(false); }
  };
  const confirmDeleteLesson = async () => {
    if (!deleteTarget) return;
    setBusy(true); setError('');
    try {
      await deleteLesson(selected, deleteTarget.id);
      setDeleteTarget(null); await Promise.all([refresh(), loadEditor(selected)]);
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not delete lesson.'); }
    finally { setBusy(false); }
  };
  const addPdf = async (event) => {
    event.preventDefault(); if (!resource.file || !resource.lessonId) return;
    setBusy(true); setError('');
    let uploadedUrl = '';
    try {
      uploadedUrl = await uploadToCloudinary(resource.file, 'resource');
      await addResource(selected, { title: resource.title, url: uploadedUrl, format: 'pdf', lesson: resource.lessonId });
      setResource({ title: '', file: null, lessonId: '' }); event.target.reset(); await loadEditor(selected);
    } catch (e) {
      const reason = e.response?.data?.error?.message || e.message || 'Unknown error.';
      setError(uploadedUrl ? `The PDF reached Cloudinary, but could not be attached to this lesson: ${reason}` : `Cloudinary could not upload the PDF: ${reason}`);
    }
    finally { setBusy(false); }
  };
  return <>
    <PageHeader title="Courses" description={isAdmin ? 'Create courses, add lesson content and attach PDF resources to individual lessons.' : 'Manage lessons and resources for your assigned courses.'} />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    <div className={`grid gap-6 ${isAdmin ? 'xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.8fr)]' : ''}`}>
      {isAdmin && <>
      <Card className="p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold"><Plus className="h-4 w-4" /> New course</h2>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Course title"><input required minLength="2" maxLength="120" value={form.title} onChange={(e) => set('title', e.target.value)} className={input} /></Field>
          <Field label="URL slug"><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(e) => set('slug', e.target.value)} className={input} placeholder="intro-to-html" /></Field>
          <Field label="Description"><textarea required maxLength="3000" rows="4" value={form.description} onChange={(e) => set('description', e.target.value)} className={`${input} h-auto py-2`} /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Level"><select className={input} value={form.level} onChange={(e) => set('level', e.target.value)}><option>beginner</option><option>intermediate</option><option>advanced</option></select></Field>
            <Field label="Thumbnail image"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadThumb(e.target.files?.[0])} className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-sunken file:px-3 file:py-2" />{form.thumbnail && <span className="text-xs text-ok">Image uploaded</span>}</Field></div>
          <Button type="submit" loading={busy}><Plus className="h-4 w-4" /> Create course draft</Button>
        </form>
      </Card>
      </>}
      <div><h2 className="mb-3 font-semibold">{isAdmin ? 'Course library' : 'Assigned courses'}</h2>{!courses ? <Spinner label="Loading courses" /> : !courses.length ? <Card><EmptyState icon={BookOpen} title={isAdmin ? 'No courses yet' : 'No courses assigned'} description={isAdmin ? 'Create your first course to get started.' : 'Ask an administrator to assign a course to your mentor account.'} /></Card> : <div className="space-y-3">{courses.map((course) => <Card key={course.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h3 className="truncate font-medium">{course.title}</h3><p className="mt-1 text-xs capitalize text-muted">{course.status} · {course.lessonCount} lessons</p></div><div className="flex gap-2"><Button size="sm" variant="secondary" disabled={busy} onClick={() => setSelected(selected === course.id ? '' : course.id)}>{selected === course.id ? 'Close editor' : 'Edit content'}</Button>{isAdmin && <Button size="sm" variant={course.status === 'published' ? 'ghost' : 'primary'} disabled={busy} onClick={() => publish(course)}>{course.status === 'published' ? 'Unpublish' : 'Publish'}</Button>}</div></div>
        {selected === course.id && <div className="mt-4 space-y-5 border-t border-line pt-4">
          {!editor ? <Spinner label="Loading course content" /> : <>
            <form onSubmit={saveCourseName} className="flex flex-wrap items-end gap-3"><div className="min-w-[12rem] flex-1"><Field label="Course name"><input required minLength="2" maxLength="120" value={courseName} onChange={(e) => setCourseName(e.target.value)} className={input} /></Field></div><Button size="sm" type="submit" loading={busy}>Save name</Button></form>
            <section><h4 className="mb-2 text-sm font-semibold">Lessons</h4>{editor.lessons.length ? <ul className="divide-y divide-line rounded-lg border border-line">{editor.lessons.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 p-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{item.position + 1}. {item.title}</p><p className="mt-0.5 text-xs text-muted">{item.resources?.length || 0} PDF resources</p></div><Button size="sm" variant="danger" disabled={busy} onClick={() => setDeleteTarget(item)}><Trash2 className="h-4 w-4" /><span className="sr-only">Delete {item.title}</span></Button></li>)}</ul> : <p className="text-sm text-muted">No lessons added yet.</p>}</section>
            <form onSubmit={addLesson} className="space-y-3 border-t border-line pt-4"><h4 className="text-sm font-semibold">Add lesson</h4><input required placeholder="Lesson title" value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} className={input} /><input placeholder="Short description" value={lesson.description} onChange={(e) => setLesson({ ...lesson, description: e.target.value })} className={input} /><input type="url" placeholder="Video URL (optional)" value={lesson.videoUrl} onChange={(e) => setLesson({ ...lesson, videoUrl: e.target.value })} className={input} /><textarea placeholder="Lesson content" rows="4" value={lesson.content} onChange={(e) => setLesson({ ...lesson, content: e.target.value })} className={`${input} h-auto py-2`} /><Button size="sm" type="submit" loading={busy}>Add lesson</Button></form>
            <form onSubmit={addPdf} className="space-y-3 border-t border-line pt-4"><h4 className="text-sm font-semibold">Attach PDF to a lesson</h4><input required placeholder="PDF title" value={resource.title} onChange={(e) => setResource({ ...resource, title: e.target.value })} className={input} /><select required aria-label="Lesson for PDF" value={resource.lessonId} onChange={(e) => setResource({ ...resource, lessonId: e.target.value })} className={input}><option value="">Choose a lesson</option>{editor.lessons.map((item) => <option key={item.id} value={item.id}>{item.position + 1}. {item.title}</option>)}</select><input required type="file" accept="application/pdf,.pdf" onChange={(e) => setResource({ ...resource, file: e.target.files?.[0] || null })} className="block w-full text-sm text-muted" /><Button size="sm" type="submit" loading={busy} disabled={!editor.lessons.length}><Upload className="h-4 w-4" /><FileText className="h-4 w-4" /> Upload PDF</Button></form>
          </>}
        </div>}
      </Card>)}</div>}</div>
    </div>
    <ConfirmDialog open={Boolean(deleteTarget)} title="Delete lesson?" message={`“${deleteTarget?.title || ''}” and its attached PDFs and progress records will be permanently removed.`} confirmLabel="Delete lesson" tone="danger" loading={busy} onConfirm={confirmDeleteLesson} onCancel={() => !busy && setDeleteTarget(null)} />
  </>;
}
