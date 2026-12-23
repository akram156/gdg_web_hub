import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, ClipboardCheck, Radio } from 'lucide-react';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { listQuizzes } from '../../services/quizService';

export default function Quizzes() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { listQuizzes().then(setData).catch(() => setError('Could not load quizzes.')); }, []);
  return <>
    <PageHeader title="Quizzes" description="Join a live lesson quiz with its session code or QR code, then review your scores here." />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    {!data ? <Spinner label="Loading quizzes" /> : <div className="space-y-8">
      <section><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Radio className="h-5 w-5 text-brand" /> Live quizzes</h2>{data.activeSessions.length ? <div className="grid gap-4 sm:grid-cols-2">{data.activeSessions.map(({ session, quiz, attempt }) => <Card key={session.code} className="p-5"><p className="text-xs text-muted">{quiz.lesson?.course?.title} · {quiz.lesson?.title}</p><h3 className="mt-2 text-lg font-semibold">{quiz.title}</h3><p className="mt-1 text-sm text-muted">{quiz.durationSeconds}s per question · {quiz.lesson?.title}</p><p className="mt-2 text-xs font-medium text-brand">{attempt?.submittedAt ? 'Completed' : session.status === 'waiting' ? 'Waiting for host' : 'Quiz in progress'}</p><Link to={`/quizzes/session/${session.code}`} className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-brand-ink">{attempt?.submittedAt ? 'View my score' : session.status === 'waiting' ? 'Open waiting room' : 'Join quiz'} <ArrowRight className="h-4 w-4" /></Link></Card>)}</div> : <Card><EmptyState icon={ClipboardCheck} title="No live quizzes right now" description="When your instructor opens a quiz session, it will appear here. You can also scan their QR code." /></Card>}</section>
      <section><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Award className="h-5 w-5 text-brand" /> My recent scores</h2>{data.results.length ? <div className="space-y-3">{data.results.map((result) => <Card key={`${result.sessionCode}-${result.submittedAt}`} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="text-xs text-muted">{result.quiz?.lesson?.course?.title} · {result.quiz?.lesson?.title}</p><h3 className="mt-1 font-semibold">{result.quiz?.title}</h3><p className="mt-1 text-sm text-muted">{result.correctCount}/{result.totalQuestions} correct</p></div><span className="text-2xl font-bold text-brand">{result.score}%</span></Card>)}</div> : <Card><EmptyState icon={Award} title="No scores yet" description="Your submitted quiz scores will appear here." /></Card>}</section>
    </div>}
  </>;
}
