import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Members from './Members';
import { useAuth } from '../../context/AuthContext';
import { memberService } from '../../services/memberService';
import { renderWithProviders, makeUser } from '../../test/utils';

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../services/memberService', () => ({
  memberService: { list: vi.fn(), update: vi.fn(), create: vi.fn() },
}));

const rows = [
  makeUser({ id: 'a1', firstName: 'Admin', lastName: 'Boss', email: 'admin@example.com', role: 'admin' }),
  makeUser({ id: 'm1', firstName: 'Nour', lastName: 'Ziane', email: 'nour@example.com', status: 'pending' }),
  makeUser({ id: 'm2', firstName: 'Walid', lastName: 'Brahimi', email: 'walid@example.com' }),
];

beforeEach(() => {
  vi.clearAllMocks();
  memberService.list.mockResolvedValue({ items: rows, meta: { page: 1, limit: 15, total: 3, totalPages: 1 } });
});

describe('Members page', () => {
  it('lists members from the API with admin actions', async () => {
    useAuth.mockReturnValue({ user: rows[0] });
    renderWithProviders(<Members />);
    expect(await screen.findByText('Nour Ziane')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add member' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Walid Brahimi' })).toBeInTheDocument();
  });

  it('asks for confirmation before approving, then calls the API', async () => {
    useAuth.mockReturnValue({ user: rows[0] });
    memberService.update.mockResolvedValue({ ...rows[1], status: 'active' });
    renderWithProviders(<Members />);
    await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    const dialog = screen.getByRole('dialog');
    expect(memberService.update).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Approve' }));
    expect(memberService.update).toHaveBeenCalledWith('m1', { status: 'active' });
  });

  it('does not offer a status button for your own row', async () => {
    useAuth.mockReturnValue({ user: rows[0] });
    renderWithProviders(<Members />);
    await screen.findByText('Admin Boss');
    // Two other members have status buttons; the admin's own row has none.
    expect(screen.getAllByRole('button', { name: /^(Approve|Deactivate|Reactivate)$/ })).toHaveLength(2);
  });

  it('is read-only for mentors', async () => {
    useAuth.mockReturnValue({ user: makeUser({ id: 'mentor1', role: 'mentor' }) });
    renderWithProviders(<Members />);
    expect(await screen.findByText('Nour Ziane')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add member' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();
  });

  it('shows an error with a retry when the API fails', async () => {
    useAuth.mockReturnValue({ user: rows[0] });
    memberService.list.mockRejectedValueOnce({ response: { status: 500, data: { error: { message: 'Something went wrong on our side.' } } } });
    renderWithProviders(<Members />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on our side.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Nour Ziane')).toBeInTheDocument();
  });
});
