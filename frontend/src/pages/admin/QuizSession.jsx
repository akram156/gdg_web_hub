import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Clock3, Radio, Users, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { advanceQuizQuestion, beginLiveQuizSession, closeQuizSession, getLeaderboard } from '../../services/quizService';

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function QuizSession() {
  const { code } = useParams();
  const [board, setBoard] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const advancingRef = useRef(false);
  const advancedIndexRef = useRef(-1);
  const joinUrl = `${window.location.origin}/join/${code}`;
  const refresh = useCallback(() => getLeaderboard(code).then(setBoard).catch(() => setError('Could not refresh the live leaderboard.')), [code]);
  useEffect(() => { refresh(); const timer = window.setInterval(refresh, 1000); return () => window.clearInterval(timer); }, [refresh]);

  const advance = useCallback(async () => {
    if (!board || board.session.status !== 'active' || advancingRef.current) return;
    advancingRef.current = true; setBusy(true); setError('');
    try { await advanceQuizQuestion(code); await refresh(); }
    catch (e) { advancedIndexRef.current = -1; setError(e.response?.data?.error?.message || 'Could not advance the quiz.'); }
    finally { advancingRef.current = false; setBusy(false); }
  }, [board, code, refresh]);

  const startQuiz = async () => {
    setBusy(true); setError('');
    try { await beginLiveQuizSession(code); await refresh(); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not start the quiz.'); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    if (!board || board.session.status !== 'active') return undefined;
    const deadline = new Date(board.session.questionDeadlineAt).getTime();
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0 && advancedIndexRef.current !== board.session.currentQuestionIndex && !advancingRef.current) {
        advancedIndexRef.current = board.session.currentQuestionIndex;
        advance();
      }
    };
    tick(); const timer = window.setInterval(tick, 250); return () => window.clearInterval(timer);
  }, [board, advance]);

  const close = async () => {
    const message = session?.status === 'waiting' ? 'Cancel this waiting room? Members will not start the quiz.' : 'End the quiz now? Members will receive scores for answers submitted so far.';
    if (!window.confirm(message)) return;
    setBusy(true); setError('');
    try { await closeQuizSession(code); await refresh(); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not close the quiz session.'); }
    finally { setBusy(false); }
  };
  const session = board?.session;
  const questionNumber = session?.status === 'waiting' ? 0 : session ? Math.min(session.currentQuestionIndex + 1, session.totalQuestions) : 0;
  const completed = session?.status === 'closed';
  return <>
    <PageHeader title="Live quiz session" description="Members can scan and join the waiting room first. Start the quiz when everyone is ready; each question timer begins as it appears." actions={<div className="flex gap-2">{session?.status === 'waiting' && <Button loading={busy} onClick={startQuiz}>Start quiz</Button>}{session?.status === 'active' && <Button variant="secondary" loading={busy} disabled={remaining === 0} onClick={advance}>{questionNumber === session?.totalQuestions ? 'Finish quiz' : 'Next question'}</Button>}{session && session.status !== 'closed' && <Button variant="danger" loading={busy} onClick={close}><XCircle className="h-4 w-4" />{session.status === 'waiting' ? 'Cancel lobby' : 'End quiz'}</Button>}</div>} />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    {!board ? <Spinner label="Loading live leaderboard" /> : <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="space-y-5"><Card className="flex flex-col items-center p-6 text-center"><p className="flex items-center gap-2 text-sm font-medium"><Radio className={`h-4 w-4 ${session.status === 'active' ? 'text-ok' : session.status === 'waiting' ? 'text-warn' : 'text-muted'}`} />{session.status === 'active' ? 'Quiz is live' : session.status === 'waiting' ? 'Waiting room is open' : 'Session finished'}</p><div className="mt-5 rounded-xl bg-white p-3"><QRCodeSVG value={joinUrl} size={190} level="M" includeMargin /></div><p className="mt-4 text-sm text-muted">Scan to join</p><p className="mt-1 rounded-lg bg-sunken px-4 py-2 font-mono text-2xl font-bold tracking-[0.2em]">{code}</p><a className="mt-3 break-all text-xs text-brand hover:underline" href={joinUrl}>{joinUrl}</a></Card>
        <Card className="p-5"><p className="text-xs font-medium uppercase tracking-wide text-muted">{session.quizTitle}</p>{session.status === 'waiting' ? <><h2 className="mt-2 font-semibold">Ready when you are</h2><p className="mt-2 text-sm text-muted">Members who scan the QR code appear in the waiting room. No question timer runs until you start the quiz.</p><p className="mt-3 text-sm font-medium">{board.leaderboard.length} {board.leaderboard.length === 1 ? 'member' : 'members'} joined</p></> : session.status === 'active' ? <><h2 className="mt-2 font-semibold">Question {questionNumber} of {session.totalQuestions}</h2><p className="mt-2 text-sm text-muted">{session.currentQuestion}</p><div className={`mt-4 flex items-center justify-center gap-2 rounded-xl p-4 font-mono text-3xl font-bold ${remaining <= 5 ? 'bg-danger-soft text-danger' : 'bg-sunken'}`}><Clock3 className="h-5 w-5" />{clock(remaining)}</div><p className="mt-2 text-center text-xs text-muted">{session.secondsPerQuestion} seconds per question</p></> : <div className="mt-3 flex items-center gap-2 text-ok"><CheckCircle2 className="h-5 w-5" />Session finished</div>}</Card></div>
      <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5"><div><h2 className="text-lg font-semibold">{completed ? 'Final leaderboard' : session.status === 'waiting' ? 'Waiting room' : `Question ${questionNumber} leaderboard`}</h2><p className="mt-1 flex items-center gap-2 text-sm text-muted"><Users className="h-4 w-4" /> {board.leaderboard.length} participants · live updates</p></div><span className="text-xs text-muted">Ranked by correct answers, then response speed</span></div>
        {board.leaderboard.length ? <ol className="divide-y divide-line">{board.leaderboard.map((entry, index) => <li key={`${entry.name}-${index}`} className="flex items-center gap-4 px-5 py-4"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${index < 3 ? 'bg-brand-soft text-brand' : 'bg-sunken text-muted'}`}>{entry.rank}</span><div className="min-w-0 flex-1"><p className="truncate font-medium">{entry.name}</p><p className="mt-1 text-xs text-muted">{entry.answeredCount}/{entry.totalQuestions} answered · {entry.correctCount} correct{entry.submittedAt ? ' · finished' : ''}</p></div><span className="text-lg font-semibold">{entry.correctCount} pts</span></li>)}</ol> : <div className="p-10 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-muted" /><p className="mt-3 font-medium">Waiting for members</p><p className="mt-1 text-sm text-muted">Members appear here when they join the quiz.</p></div>}
      </Card>
    </div>}
  </>;
}
