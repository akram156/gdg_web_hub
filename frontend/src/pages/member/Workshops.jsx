import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, MapPin, UserRound } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { listUpcomingWorkshops } from '../../services/workshopService';
import { fullName } from '../../utils/format';

const formatTime = (value) => new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export default function Workshops() {
  const [workshops, setWorkshops] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { listUpcomingWorkshops().then(setWorkshops).catch(() => setError('Could not load upcoming workshops.')); }, []);
  return <>
    <PageHeader title="Workshops" description="See the next scheduled workshop for each course." />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    {!workshops ? <Spinner label="Loading workshops" /> : workshops.length ? <div className="grid gap-4 md:grid-cols-2">{workshops.map((workshop) => <Card key={workshop.id} className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand">{workshop.course.title}</p><h2 className="mt-2 text-lg font-semibold">Next workshop</h2><div className="mt-4 space-y-3 text-sm"><p className="flex items-center gap-3"><CalendarDays className="h-5 w-5 text-brand" />{formatTime(workshop.scheduledAt)}</p><p className="flex items-center gap-3"><UserRound className="h-5 w-5 text-brand" />{fullName(workshop.mentor)}</p><p className="flex items-center gap-3"><MapPin className="h-5 w-5 text-brand" />{workshop.labNumber}</p></div></Card>)}</div> : <Card><EmptyState icon={CalendarDays} title="No upcoming workshops" description="When your instructors schedule the next course workshops, the details will appear here." /></Card>}
  </>;
}
