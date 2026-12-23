import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3 } from 'lucide-react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { getSessionInfo, recordQuizAnswer, startAttempt as beginAttempt } from '../../services/quizService';

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function QuizSession() {
  const { code } = useParams();
  const [info, setInfo] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [result, setResult] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [waitingInLobby, setWaitingInLobby] = useState(false);
  const startedRef = useRef(false);
  const questionIndexRef = useRef(-1);
  const selectedRef = useRef(-1);

  const syncAttempt = useCallback(async () => {
    const latest = await getSessionInfo(code);
    setInfo(latest);
    if (latest.attempt?.submittedAt) {
      setResult({ score: latest.attempt.score, correctCount: latest.attempt.correctCount, totalQuestions: latest.attempt.totalQuestions, durationMs: latest.attempt.durationMs });
      setAttempt(null);
      return;
    }
    if (latest.session.status === 'closed') { setAttempt(null); return; }
    if (latest.session.status === 'waiting') {
      if (!startedRef.current) {
        const data = await beginAttempt(code);
        if (data.submitted) { setResult(data.result); return; }
        startedRef.current = true;
      }
      setWaitingInLobby(true);
      return;
    }
    if (latest.session.status !== 'active') return;
    setWaitingInLobby(false);
    if (!startedRef.current) return;
    if (latest.session.currentQuestionIndex !== questionIndexRef.current) {
      const data = await beginAttempt(code);
      if (data.submitted) { setResult(data.result); setAttempt(null); return; }
      questionIndexRef.current = data.attempt.currentQuestionIndex;
      selectedRef.current = data.selectedIndex;
      setAttempt(data);
    }
  }, [code]);

  useEffect(() => {
    let alive = true;
    syncAttempt().catch(() => alive && setError('This quiz session is unavailable or has closed.'));
    return () => { alive = false; };
  }, [code, syncAttempt]);

  useEffect(() => {
    if (!info || result || !['waiting', 'active'].includes(info.session.status)) return undefined;
    const timer = window.setInterval(() => syncAttempt().catch(() => {}), 1000);
    return () => window.clearInterval(timer);
  }, [info?.session?.status, info?.session?.currentQuestionIndex, attempt?.attempt?.currentQuestionIndex, result, syncAttempt]);

  useEffect(() => {
    if (!attempt || result) return undefined;
    const deadline = new Date(attempt.attempt.deadlineAt).getTime();
    const update = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    update(); const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [attempt, result]);

  const start = async () => {
    setBusy(true); setError('');
    try {
      const data = await beginAttempt(code);
      if (data.submitted) { setResult(data.result); return; }
      if (data.waiting) { startedRef.current = true; setWaitingInLobby(true); return; }
      startedRef.current = true; questionIndexRef.current = data.attempt.currentQuestionIndex; selectedRef.current = data.selectedIndex;
      setWaitingInLobby(false);
      setAttempt(data);
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not start the quiz.'); }
    finally { setBusy(false); }
  };

  const choose = async (index) => {
    if (!attempt || remaining <= 0) return;
    selectedRef.current = index;
    setAttempt((current) => current ? { ...current, selectedIndex: index } : current);
    try { await recordQuizAnswer(code, attempt.currentQuestion.id, index); }
    catch (e) { setError(e.response?.data?.error?.message || 'Your answer could not be saved.'); }
  };

  if (!info) return <><PageHeader title="Quiz" /><Spinner label="Loading quiz" />{error && <p role="alert" className="text-sm text-danger">{error}</p>}</>;
  if (result) return <><PageHeader title="Quiz result" description={info.quiz.title} /><Card className="mx-auto max-w-xl p-8 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-ok" /><p className="mt-4 text-sm text-muted">Your score</p><p className="mt-1 text-5xl font-bold text-brand">{result.score}%</p><p className="mt-3 text-muted">{result.correctCount} out of {result.totalQuestions} correct</p><Link to="/quizzes" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"><ArrowLeft className="h-4 w-4" /> Back to quizzes</Link></Card></>;
  if (waitingInLobby && info.session.status === 'waiting') return <><PageHeader title={info.quiz.title} description={`${info.quiz.lesson?.course?.title || ''} · ${info.quiz.lesson?.title || ''}`} /><Card className="mx-auto max-w-xl p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-brand"><Clock3 className="h-6 w-6" /></div><h2 className="mt-4 text-xl font-semibold">You’re in the waiting room</h2><p className="mt-2 text-sm text-muted">The quiz will begin when your host starts it. Your question timer has not started yet.</p>{error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}</Card></>;
  if (!attempt) return <><PageHeader title={info.quiz.title} description={`${info.quiz.lesson?.course?.title || ''} · ${info.quiz.lesson?.title || ''}`} />{error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}<Card className="mx-auto max-w-xl p-6 text-center"><p className="text-sm text-muted">{info.quiz.questionCount} questions · {info.quiz.secondsPerQuestion} seconds per question</p>{info.session.status === 'active' ? <Button className="mt-5" loading={busy} onClick={start}>Join quiz</Button> : <p className="mt-5 text-sm text-muted">This session has closed.</p>}</Card></>;

  const question = attempt.currentQuestion;
  const questionNumber = attempt.attempt.currentQuestionIndex + 1;
  return <><PageHeader title={attempt.quiz.title} description={`Question ${questionNumber} of ${attempt.quiz.questionCount}`} actions={<span className={`flex items-center gap-2 rounded-lg px-3 py-2 font-mono font-semibold ${remaining <= 5 ? 'bg-danger-soft text-danger' : 'bg-sunken'}`}><Clock3 className="h-4 w-4" />{clock(remaining)}</span>} />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    <Card className="mx-auto max-w-3xl p-5 sm:p-7"><p className="text-xs font-medium uppercase tracking-wide text-muted">Question {questionNumber} · {attempt.quiz.secondsPerQuestion} seconds</p><h2 className="mt-2 text-lg font-semibold">{question.prompt}</h2><div className="mt-5 grid gap-2 sm:grid-cols-2">{question.options.map((option, index) => <button key={index} type="button" disabled={remaining <= 0} aria-pressed={attempt.selectedIndex === index} onClick={() => choose(index)} className={`rounded-xl border p-4 text-left text-sm transition-colors disabled:opacity-60 ${attempt.selectedIndex === index ? 'border-brand bg-brand-soft text-ink' : 'border-line hover:bg-sunken'}`}><span className="mr-2 font-semibold">{String.fromCharCode(65 + index)}.</span>{option}</button>)}</div>
      {remaining === 0 && <p className="mt-5 text-center text-sm text-muted">Time is up. Waiting for the host to show the next question…</p>}
    </Card>
  </>;
}
