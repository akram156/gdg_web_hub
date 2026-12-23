import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, UserPlus, Clock } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { memberService } from '../../services/memberService';
import { getErrorMessage } from '../../utils/errors';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/dashboard/StatCard';

const STATUS_COLORS = { active: '#34a853', pending: '#fbbc04', deactivated: '#ea4335' };
const LEVEL_COLOR = '#4285f4';

export default function Overview() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    memberService.stats().then(setStats).catch((e) => setError(getErrorMessage(e)));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorMessage message={error} onRetry={load} />;
  if (!stats) return <Spinner label="Loading overview" />;

  const statusData = Object.entries(stats.byStatus).map(([name, value]) => ({ name, value }));
  const levelData = Object.entries(stats.byLevel).map(([name, value]) => ({ name, value }));
  const hasMembers = stats.total > 0;

  return (
    <>
      <PageHeader title="Overview" description={`Department membership at a glance, ${user.firstName}.`} />

      {stats.byStatus.pending > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-warn">
          <p>
            <span className="num font-semibold">{stats.byStatus.pending}</span>{' '}
            {stats.byStatus.pending === 1 ? 'account is' : 'accounts are'} waiting for approval.
          </p>
          <Link to="/admin/members?status=pending" className="font-medium underline underline-offset-2">Review requests</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total members" value={stats.total} icon={Users} />
        <StatCard label="Active" value={stats.byStatus.active} icon={UserCheck} tone="text-ok" />
        <StatCard label="Awaiting approval" value={stats.byStatus.pending} icon={Clock} tone="text-warn" />
        <StatCard label="Joined in last 30 days" value={stats.joinedLast30Days} icon={UserPlus} />
      </div>

      {hasMembers && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="text-base font-semibold">Accounts by status</h2>
            <div className="mt-4 h-64 text-muted">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                    {statusData.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-base font-semibold">Members by learning level</h2>
            <div className="mt-4 h-64 text-muted">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={levelData} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(128,128,128,0.1)' }} />
                  <Bar dataKey="value" name="Members" fill={LEVEL_COLOR} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
