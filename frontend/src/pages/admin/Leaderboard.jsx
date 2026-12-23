import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, Medal, Trophy, Users } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Badge, { statusTone } from '../../components/common/Badge';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { leaderboardCourses, getCourseLeaderboard } from '../../services/leaderboardService';
import { fullName } from '../../utils/format';

const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';

export default function Leaderboard() {
  const [courses, setCourses] = useState(null);
  const [courseId, setCourseId] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    leaderboardCourses().then((items) => { setCourses(items); if (items.length) setCourseId(items[0].id); }).catch(() => { setCourses([]); setError('Could not load courses.'); });
  }, []);
  useEffect(() => {
    if (!courseId) { setData(null); return undefined; }
    let active = true;
    setLoading(true); setError(''); setData(null);
    getCourseLeaderboard(courseId).then((result) => active && setData(result)).catch((e) => active && setError(e.response?.data?.error?.message || 'Could not load the course leaderboard.')).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [courseId]);

  const summary = useMemo(() => {
    const ranked = data?.leaderboard || [];
    const scored = ranked.filter((entry) => entry.possibleAnswers > 0);
    return { enrolled: ranked.length, scored: scored.length, top: scored[0] || null };
  }, [data]);

  return <>
    <PageHeader title="Leaderboard" description="Compare enrolled members by their submitted quiz results in each course." />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    <Card className="mb-6 grid gap-4 p-5 md:grid-cols-2 md:items-end"><div><p className="text-xs font-semibold uppercase tracking-wide text-brand">Department</p><p className="mt-1 font-medium">GDG Web Development</p><p className="mt-1 text-xs text-muted">Course leaderboard</p></div><Field label="Course"><select className={input} value={courseId} onChange={(e) => setCourseId(e.target.value)} disabled={!courses?.length}><option value="">Choose a course</option>{courses?.map((course) => <option value={course.id} key={course.id}>{course.title} · {course.enrolledCount} enrolled</option>)}</select></Field></Card>
    {courses === null || loading ? <Spinner label="Loading leaderboard" /> : !courses.length ? <Card><EmptyState icon={BookOpen} title="No courses available" description="Create courses and enroll members to start building course leaderboards." /></Card> : data && <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3"><Card className="p-5"><p className="flex items-center gap-2 text-sm text-muted"><Users className="h-4 w-4" />Enrolled members</p><p className="mt-2 text-3xl font-semibold">{summary.enrolled}</p></Card><Card className="p-5"><p className="flex items-center gap-2 text-sm text-muted"><Award className="h-4 w-4" />Members with quiz scores</p><p className="mt-2 text-3xl font-semibold">{summary.scored}</p></Card><Card className="p-5"><p className="flex items-center gap-2 text-sm text-muted"><Trophy className="h-4 w-4" />Top member</p><p className="mt-2 truncate text-xl font-semibold">{summary.top ? fullName(summary.top.member) : 'No scores yet'}</p></Card></div>
      <Card className="overflow-hidden"><div className="border-b border-line p-5"><h2 className="text-lg font-semibold">{data.course.title}</h2><p className="mt-1 text-sm text-muted">Ranked by weighted quiz accuracy, then completed quizzes and correct answers.</p></div>
        {data.leaderboard.length ? <div className="overflow-x-auto"><table className="w-full min-w-[48rem] text-left text-sm"><thead className="border-b border-line bg-sunken/60 text-xs text-muted"><tr><th className="px-4 py-3 font-medium">Rank</th><th className="px-4 py-3 font-medium">Member</th><th className="px-4 py-3 font-medium">Quiz score</th><th className="px-4 py-3 font-medium">Quizzes completed</th><th className="px-4 py-3 font-medium">Correct answers</th><th className="px-4 py-3 font-medium">Account</th></tr></thead><tbody className="divide-y divide-line">{data.leaderboard.map((entry) => <tr key={entry.member.id} className={entry.rank <= 3 && entry.possibleAnswers ? 'bg-brand-soft/30' : ''}><td className="px-4 py-3"><span className="inline-flex items-center gap-2 font-semibold">{entry.rank <= 3 && entry.possibleAnswers && <Medal className={`h-4 w-4 ${entry.rank === 1 ? 'text-warn' : 'text-brand'}`} />}<span>#{entry.rank}</span></span></td><td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar user={entry.member} size="sm" /><div className="min-w-0"><p className="truncate font-medium">{fullName(entry.member)}</p><p className="truncate text-xs text-muted">{entry.member.email}</p></div></div></td><td className="px-4 py-3">{entry.possibleAnswers ? <span className="font-semibold">{entry.scorePercent}%</span> : <span className="text-muted">No scores yet</span>}</td><td className="px-4 py-3">{entry.completedQuizzes}</td><td className="px-4 py-3">{entry.correctAnswers}/{entry.possibleAnswers}</td><td className="px-4 py-3"><Badge tone={statusTone[entry.member.status] || 'neutral'}>{entry.member.status}</Badge></td></tr>)}</tbody></table></div> : <EmptyState icon={Trophy} title="No enrolled members" description="Members will appear after they enroll in this course." />}
      </Card>
    </>}
  </>;
}
