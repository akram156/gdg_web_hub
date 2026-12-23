import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Field from '../../components/common/Field';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import { createEvent, deleteEvent, listEvents, updateEvent } from '../../services/eventService';

const input = 'h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm text-ink';
const blank = { title: '', description: '', startsAt: '', endsAt: '', location: '' };
const toLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const dateTime = (value) => new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export default function Events() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [events, setEvents] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [dateTbd, setDateTbd] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = () => listEvents().then(setEvents).catch(() => setError('Could not load events.'));
  useEffect(() => { refresh(); }, []);

  const edit = (event) => {
    setEditing(event);
    setDateTbd(!event.startsAt);
    setForm({ title: event.title, description: event.description || '', startsAt: toLocalInput(event.startsAt), endsAt: toLocalInput(event.endsAt), location: event.location });
  };
  const reset = () => { setEditing(null); setForm(blank); setDateTbd(false); };
  const submit = async (e) => {
    e.preventDefault(); if (!isAdmin) return;
    setBusy(true); setError('');
    try {
      const payload = { ...form, startsAt: dateTbd ? null : new Date(form.startsAt).toISOString(), endsAt: dateTbd || !form.endsAt ? null : new Date(form.endsAt).toISOString() };
      if (editing) await updateEvent(editing.id, payload); else await createEvent(payload);
      reset(); await refresh();
    } catch (err) { setError(err.response?.data?.error?.message || 'Could not save this event.'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true); setError('');
    try { await deleteEvent(deleteTarget.id); if (editing?.id === deleteTarget.id) reset(); setDeleteTarget(null); await refresh(); }
    catch (err) { setError(err.response?.data?.error?.message || 'Could not remove this event.'); }
    finally { setBusy(false); }
  };

  return <>
    <PageHeader title="Events" description={isAdmin ? 'Add department events and keep their dates, times and locations up to date.' : 'View the department events and their schedules.'} />
    {error && <p role="alert" className="mb-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    {isAdmin && <Card className="mb-6 p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold">{editing ? <><Pencil className="h-4 w-4" /> Edit event</> : <><Plus className="h-4 w-4" /> Add an event</>}</h2><form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <Field label="Event name"><input required minLength="2" maxLength="160" className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
      <Field label="Location"><input required maxLength="160" className={input} placeholder="Main hall" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
      <div className="md:col-span-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dateTbd} onChange={(e) => { setDateTbd(e.target.checked); if (e.target.checked) setForm({ ...form, startsAt: '', endsAt: '' }); }} className="h-4 w-4 accent-[rgb(var(--brand))]" />Date to be specified later</label></div>
      {!dateTbd && <><Field label="Date and start time"><input required type="datetime-local" className={input} value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></Field>
      <Field label="End date and time (optional)"><input type="datetime-local" min={form.startsAt || undefined} className={input} value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></Field></>}
      <div className="md:col-span-2"><Field label="Description"><textarea rows="3" maxLength="3000" className={`${input} h-auto py-2`} placeholder="Event details" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
      <div className="flex gap-2 md:col-span-2"><Button type="submit" loading={busy}>{editing ? 'Save event' : 'Add event'}</Button>{editing && <Button type="button" variant="secondary" disabled={busy} onClick={reset}>Cancel</Button>}</div>
    </form></Card>}
    {!events ? <Spinner label="Loading events" /> : events.length ? <section><h2 className="mb-3 font-semibold">{isAdmin ? 'Department event schedule' : 'Department events'}</h2><div className="grid gap-4 md:grid-cols-2">{events.map((event) => <Card key={event.id} className="p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-lg font-semibold">{event.title}</h3><p className="mt-3 flex items-start gap-2 text-sm text-muted"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{event.startsAt ? dateTime(event.startsAt) : 'Date to be specified later'}</p>{event.endsAt && <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Clock3 className="h-4 w-4 text-brand" />Until {dateTime(event.endsAt)}</p>}<p className="mt-2 flex items-center gap-2 text-sm text-muted"><MapPin className="h-4 w-4 text-brand" />{event.location}</p>{event.description && <p className="mt-4 whitespace-pre-wrap text-sm">{event.description}</p>}</div>{isAdmin && <div className="flex shrink-0 gap-2"><Button size="sm" variant="secondary" disabled={busy} onClick={() => edit(event)} aria-label={`Edit ${event.title}`}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="danger" disabled={busy} onClick={() => setDeleteTarget(event)} aria-label={`Remove ${event.title}`}><Trash2 className="h-4 w-4" /></Button></div>}</div></Card>)}</div></section> : <Card><EmptyState icon={CalendarDays} title="No events added yet" description={isAdmin ? 'Add the first event to publish the department schedule.' : 'Upcoming department events will appear here.'} /></Card>}
    <ConfirmDialog open={Boolean(deleteTarget)} title="Remove event?" message={`“${deleteTarget?.title || ''}” will be removed from the event schedule for members.`} confirmLabel="Remove event" tone="danger" loading={busy} onConfirm={remove} onCancel={() => !busy && setDeleteTarget(null)} />
  </>;
}
