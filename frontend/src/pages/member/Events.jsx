import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { listMemberEvents } from '../../services/eventService';

const dateTime = (value) => new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export default function Events() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { listMemberEvents().then(setEvents).catch(() => setError('Could not load events.')); }, []);
  return <>
    <PageHeader title="Events" description="See the department’s event schedule for the year." />
    {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
    {!events ? <Spinner label="Loading events" /> : events.length ? <div className="grid gap-4 md:grid-cols-2">{events.map((event) => <Card key={event.id} className="p-5"><h2 className="text-lg font-semibold">{event.title}</h2><div className="mt-4 space-y-3 text-sm"><p className="flex items-start gap-2 text-muted"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{event.startsAt ? dateTime(event.startsAt) : 'Date to be specified later'}</p>{event.endsAt && <p className="flex items-center gap-2 text-muted"><Clock3 className="h-4 w-4 text-brand" />Until {dateTime(event.endsAt)}</p>}<p className="flex items-center gap-2 text-muted"><MapPin className="h-4 w-4 text-brand" />{event.location}</p></div>{event.description && <p className="mt-4 whitespace-pre-wrap text-sm">{event.description}</p>}</Card>)}</div> : <Card><EmptyState icon={CalendarDays} title="No events scheduled" description="Department events will appear here once they are added." /></Card>}
  </>;
}
