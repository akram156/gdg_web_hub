import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Plus, Radio, Trash2 } from 'lucide-react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { getCourse, listCourses } from '../../services/courseService';
import { addQuestion, createQuiz, deleteQuestion, getQuiz, listQuizzes, startQuizSession, updateQuiz } from '../../services/quizService';

const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';
const emptyQuestion = { prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' };

export default function Quizzes() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState(null);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [courseDetail, setCourseDetail] = useState(null);
  const [lessonId, setLessonId] = useState('');
  const [title, setTitle] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(30);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDuration, setEditDuration] = useState(30);
  const [question, setQuestion] = useState(emptyQuestion);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = () => listQuizzes().then((result) => setQuizzes(result.quizzes)).catch(() => setError('Could not load quizzes.'));
  const loadQuiz = (id) => getQuiz(id).then((result) => { setDetail(result); setEditTitle(result.quiz.title); setEditDuration(result.quiz.durationSeconds); return result; });
  useEffect(() => { refresh(); listCourses().then(setCourses).catch(() => setCourses([])); }, []);
  useEffect(() => {
    setCourseDetail(null); setLessonId('');
    if (courseId) getCourse(courseId).then(setCourseDetail).catch(() => setError('Could not load course lessons.'));
  }, [courseId]);
  useEffect(() => {
    setDetail(null);
    if (selectedId) loadQuiz(selectedId).catch(() => setError('Could not load quiz.'));
  }, [selectedId]);
  const create = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const quiz = await createQuiz({ lesson: lessonId, title, durationSeconds: Number(durationSeconds) });
      setTitle(''); await refresh(); setSelectedId(quiz.id);
    } catch (e) { setError(e.response?.data?.error?.message || e.message || 'Could not create quiz.'); }
    finally { setBusy(false); }
  };
  const saveQuiz = async (patch) => {
    setBusy(true); setError('');
    try { await updateQuiz(selectedId, patch); await Promise.all([loadQuiz(selectedId), refresh()]); }
    catch (e) { setError(e.response?.data?.error?.message || e.message || 'Could not update quiz.'); }
    finally { setBusy(false); }
  };
  const add = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await addQuestion(selectedId, question); setQuestion(emptyQuestion); await Promise.all([loadQuiz(selectedId), refresh()]); }
    catch (e) { setError(e.response?.data?.error?.message || e.message || 'Could not add question.'); }
    finally { setBusy(false); }
  };
  const remove = async (questionId) => {
    if (!window.confirm('Delete this question from the quiz?')) return;
    setBusy(true); setError('');
    try { await deleteQuestion(selectedId, questionId); await Promise.all([loadQuiz(selectedId), refresh()]); }
    catch (e) { setError(e.response?.data?.error?.message || e.message || 'Could not delete question.'); }
    finally { setBusy(false); }
  };
  const startSession = async () => {
    setBusy(true); setError('');
    try { const { session } = await startQuizSession(selectedId); navigate(`/admin/quizzes/session/${session.code}`); }
    catch (e) { setError(e.response?.data?.error?.message || e.message || 'Could not start a session.'); }
    finally { setBusy(false); }
  };
  const changeOption = (index, value) => setQuestion((current) => ({ ...current, options: current.options.map((option, i) => i === index ? value : option) }));
  return <>
    <PageHeader title="Quizzes" description="Create four-choice quizzes for lessons, then run a live session with a QR join code." />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    <div className="grid gap-6 xl:grid-cols-[minmax(19rem,0.75fr)_minmax(0,1.25fr)]">
      <div className="space-y-5">
        <Card className="p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold"><Plus className="h-4 w-4" /> New quiz</h2>
          <form onSubmit={create} className="space-y-4">
            <Field label="Course"><select required className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></Field>
            <Field label="Lesson"><select required disabled={!courseDetail} className={input} value={lessonId} onChange={(e) => setLessonId(e.target.value)}><option value="">Choose a lesson</option>{courseDetail?.lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.position + 1}. {lesson.title}{lesson.quiz ? ' · quiz exists' : ''}</option>)}</select></Field>
            <Field label="Quiz title"><input required minLength="2" maxLength="160" className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lesson review" /></Field>
            <Field label="Time per question (seconds)"><input required type="number" min="5" max="600" step="5" className={input} value={durationSeconds} onChange={(e) => setDurationSeconds(e.target.value)} /></Field>
            <Button type="submit" loading={busy} disabled={!lessonId}><Plus className="h-4 w-4" /> Create draft</Button>
          </form>
        </Card>
        <section><h2 className="mb-3 font-semibold">Quiz library</h2>{!quizzes ? <Spinner label="Loading quizzes" /> : quizzes.length === 0 ? <Card><EmptyState icon={ClipboardCheck} title="No quizzes yet" description="Create a quiz and attach it to a lesson." /></Card> : <div className="space-y-2">{quizzes.map((quiz) => <Card key={quiz.id} className={`p-4 ${selectedId === quiz.id ? 'border-brand' : ''}`}><div className="flex items-start justify-between gap-3"><button onClick={() => setSelectedId(quiz.id)} className="min-w-0 text-left"><span className="block truncate font-medium">{quiz.title}</span><span className="mt-1 block text-xs text-muted">{quiz.lesson?.course?.title} · {quiz.lesson?.title}</span><span className="mt-1 block text-xs capitalize text-muted">{quiz.status} · {quiz.questionCount} questions</span></button>{quiz.liveSession && <Button size="sm" variant="secondary" onClick={() => navigate(`/admin/quizzes/session/${quiz.liveSession.code}`)}><Radio className="h-4 w-4" /> Live</Button>}</div></Card>)}</div>}</section>
      </div>
      <div>{!selectedId ? <Card className="h-fit"><EmptyState icon={ClipboardCheck} title="Choose a quiz" description="Select a quiz from your library to edit questions, publish it or start a live session." /></Card> : !detail ? <Spinner label="Loading quiz" /> : <div className="space-y-5">
        <Card className="p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-semibold">{detail.quiz.title}</h2><p className="mt-1 text-sm text-muted">{detail.quiz.lesson?.course?.title} · {detail.quiz.lesson?.title}</p><p className="mt-1 text-xs text-muted">{detail.quiz.durationSeconds} seconds for each question</p></div><div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={busy} onClick={() => saveQuiz({ status: detail.quiz.status === 'published' ? 'draft' : 'published' })}>{detail.quiz.status === 'published' ? 'Unpublish' : 'Publish'}</Button>{detail.quiz.status === 'published' && <Button loading={busy} onClick={startSession}><Radio className="h-4 w-4" /> Start live session</Button>}</div></div>
          <form onSubmit={(e) => { e.preventDefault(); saveQuiz({ title: editTitle, durationSeconds: Number(editDuration) }); }} className="mt-5 grid gap-3 sm:grid-cols-[1fr_12rem_auto]"><input aria-label="Quiz title" className={input} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} /><input aria-label="Seconds per question" title="Seconds per question" type="number" min="5" max="600" className={input} value={editDuration} onChange={(e) => setEditDuration(e.target.value)} /><Button type="submit" variant="secondary" loading={busy}>Save details</Button></form>
        </Card>
        <Card className="p-5"><h3 className="font-semibold">Questions <span className="text-sm font-normal text-muted">({detail.questions.length}/50)</span></h3>{detail.questions.length === 0 ? <p className="mt-2 text-sm text-muted">Add at least one question before publishing.</p> : <ol className="mt-3 space-y-3">{detail.questions.map((item, index) => <li key={item.id} className="rounded-lg border border-line p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-medium">{index + 1}. {item.prompt}</p><ul className="mt-2 grid gap-1 sm:grid-cols-2">{item.options.map((option, i) => <li key={i} className={`text-sm ${i === item.correctIndex ? 'font-semibold text-ok' : 'text-muted'}`}>{String.fromCharCode(65 + i)}. {option}{i === item.correctIndex ? ' · correct' : ''}</li>)}</ul>{item.explanation && <p className="mt-2 text-xs text-muted">{item.explanation}</p>}</div><Button size="sm" variant="danger" disabled={busy} onClick={() => remove(item.id)} aria-label={`Delete question ${index + 1}`}><Trash2 className="h-4 w-4" /></Button></div></li>)}</ol>}
          <form onSubmit={add} className="mt-5 space-y-3 border-t border-line pt-5"><h4 className="font-medium">Add question</h4><textarea required minLength="2" maxLength="1000" rows="3" className={`${input} h-auto py-2`} placeholder="Write your question" value={question.prompt} onChange={(e) => setQuestion({ ...question, prompt: e.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2">{question.options.map((option, index) => <div key={index} className="flex items-center gap-2"><input type="radio" name="correct-option" aria-label={`Mark option ${index + 1} correct`} checked={question.correctIndex === index} onChange={() => setQuestion({ ...question, correctIndex: index })} className="h-4 w-4 accent-[rgb(var(--brand))]" /><input required maxLength="300" className={input} placeholder={`Option ${String.fromCharCode(65 + index)}`} value={option} onChange={(e) => changeOption(index, e.target.value)} /></div>)}</div>
            <input maxLength="1000" className={input} placeholder="Explanation shown to you (optional)" value={question.explanation} onChange={(e) => setQuestion({ ...question, explanation: e.target.value })} />
            <Button type="submit" loading={busy} disabled={detail.questions.length >= 50}><Plus className="h-4 w-4" /> Add question</Button>
          </form>
        </Card>
      </div>}</div>
    </div>
  </>;
}
