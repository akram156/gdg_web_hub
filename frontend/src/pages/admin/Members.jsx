import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, UserPlus, Users } from 'lucide-react';
import { memberService } from '../../services/memberService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { getErrorMessage } from '../../utils/errors';
import { capitalize, formatDate, fullName } from '../../utils/format';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge, { roleTone, statusTone } from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import SearchField from '../../components/common/SearchField';
import { Select } from '../../components/common/Field';
import { Table, THead, Th, TBody, Td } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PageHeader from '../../components/common/PageHeader';
import MemberFormModal from '../../components/dashboard/MemberFormModal';

const PAGE_SIZE = 15;

// What the one-click status button does for each current status.
const statusAction = {
  pending: { label: 'Approve', next: 'active', tone: 'primary', verb: 'Approve' },
  active: { label: 'Deactivate', next: 'deactivated', tone: 'danger', verb: 'Deactivate' },
  deactivated: { label: 'Reactivate', next: 'active', tone: 'primary', verb: 'Reactivate' },
};

export default function Members() {
  const { user: me } = useAuth();
  const toast = useToast();
  const isAdmin = me.role === 'admin';
  const [params, setParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const role = params.get('role') || '';
  const status = params.get('status') || '';
  const level = params.get('level') || '';
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [acting, setActing] = useState(false);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  useEffect(() => setPage(1), [debouncedSearch, role, status, level]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    memberService
      .list({ page, limit: PAGE_SIZE, search: debouncedSearch || undefined, role: role || undefined, status: status || undefined, level: level || undefined, sort: 'newest' })
      .then((res) => active && setData(res))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [page, debouncedSearch, role, status, level, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (m) => { setEditing(m); setFormOpen(true); };

  const onSaved = (saved, wasEdit) => {
    setFormOpen(false);
    toast.success(wasEdit ? `${fullName(saved)} was updated.` : `${fullName(saved)} was added.`);
    reload();
  };

  const runStatusChange = async () => {
    setActing(true);
    try {
      const updated = await memberService.update(confirm.member.id, { status: confirm.action.next });
      toast.success(`${fullName(updated)}: ${confirm.action.label.toLowerCase()} done.`);
      setConfirm(null);
      reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
      setConfirm(null);
    } finally {
      setActing(false);
    }
  };

  const filtered = Boolean(debouncedSearch || role || status || level);

  return (
    <>
      <PageHeader
        title="Members"
        description={isAdmin ? 'Approve registrations, manage roles and keep the roster current.' : 'Browse department members.'}
        actions={isAdmin && <Button onClick={openCreate}><UserPlus className="h-4 w-4" /> Add member</Button>}
      />

      <Card>
        <div className="grid gap-3 border-b border-line p-4 md:grid-cols-[1fr_repeat(3,10rem)]">
          <SearchField value={search} onChange={setSearch} placeholder="Search by name or email" label="Search members" />
          <Select aria-label="Filter by role" value={role} onChange={(e) => setFilter('role', e.target.value)}>
            <option value="">All roles</option><option value="member">Members</option><option value="mentor">Mentors</option><option value="admin">Admins</option>
          </Select>
          <Select aria-label="Filter by status" value={status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="deactivated">Deactivated</option>
          </Select>
          <Select aria-label="Filter by level" value={level} onChange={(e) => setFilter('level', e.target.value)}>
            <option value="">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
          </Select>
        </div>

        {error ? (
          <div className="p-4"><ErrorMessage message={error} onRetry={reload} /></div>
        ) : loading && data.items.length === 0 ? (
          <Spinner label="Loading members" />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? 'No members match these filters' : 'No members yet'}
            description={filtered ? 'Try a different search or clear a filter.' : 'Add the first member to get started.'}
            action={filtered ? <Button variant="secondary" onClick={() => { setSearch(''); setParams({}, { replace: true }); }}>Clear filters</Button> : isAdmin && <Button onClick={openCreate}>Add member</Button>}
          />
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <Table>
              <THead>
                <tr>
                  <Th>Member</Th><Th>Role</Th><Th>Status</Th><Th>Level</Th><Th>Joined</Th>
                  {isAdmin && <Th className="text-right">Actions</Th>}
                </tr>
              </THead>
              <TBody>
                {data.items.map((m) => {
                  const action = statusAction[m.status];
                  const self = m.id === me.id;
                  return (
                    <tr key={m.id}>
                      <Td>
                        <div className="flex items-center gap-3">
                          <Avatar user={m} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{fullName(m)}{self && <span className="ml-2 text-xs font-normal text-muted">you</span>}</p>
                            <p className="truncate text-xs text-muted">{m.email}</p>
                          </div>
                        </div>
                      </Td>
                      <Td><Badge tone={roleTone[m.role]}>{capitalize(m.role)}</Badge></Td>
                      <Td><Badge tone={statusTone[m.status]}>{capitalize(m.status)}</Badge></Td>
                      <Td>{capitalize(m.learningLevel)}</Td>
                      <Td className="text-muted">{formatDate(m.joinedAt)}</Td>
                      {isAdmin && (
                        <Td>
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="secondary" onClick={() => openEdit(m)} aria-label={`Edit ${fullName(m)}`}>
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </Button>
                            {!self && (
                              <Button size="sm" variant={action.tone === 'danger' ? 'secondary' : 'primary'} onClick={() => setConfirm({ member: m, action })}>
                                {action.label}
                              </Button>
                            )}
                          </div>
                        </Td>
                      )}
                    </tr>
                  );
                })}
              </TBody>
            </Table>
            <Pagination meta={data.meta} onPage={setPage} />
          </div>
        )}
      </Card>

      {isAdmin && (
        <>
          <MemberFormModal open={formOpen} member={editing} isSelf={editing?.id === me.id} onClose={() => setFormOpen(false)} onSaved={onSaved} />
          <ConfirmDialog
            open={Boolean(confirm)}
            title={confirm ? `${confirm.action.verb} ${fullName(confirm.member)}?` : ''}
            message={
              confirm?.action.next === 'deactivated'
                ? 'They will be signed out immediately and will not be able to sign in until reactivated.'
                : confirm?.member.status === 'pending'
                  ? 'They will be able to sign in right away.'
                  : 'They will be able to sign in again.'
            }
            confirmLabel={confirm?.action.label}
            tone={confirm?.action.tone}
            loading={acting}
            onConfirm={runStatusChange}
            onCancel={() => setConfirm(null)}
          />
        </>
      )}
    </>
  );
}
