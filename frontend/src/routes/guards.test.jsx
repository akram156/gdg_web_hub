import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './guards';
import { useAuth } from '../context/AuthContext';
import { renderWithProviders, makeUser } from '../test/utils';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));

const ui = (
  <Routes>
    <Route path="/login" element={<p>login page</p>} />
    <Route element={<GuestRoute />}><Route path="/guest" element={<p>guest page</p>} /></Route>
    <Route element={<ProtectedRoute roles={['member']} />}><Route path="/" element={<p>member page</p>} /></Route>
    <Route element={<ProtectedRoute roles={['admin', 'mentor']} />}><Route path="/admin" element={<p>admin page</p>} /></Route>
  </Routes>
);

const as = (user, loading = false) => useAuth.mockReturnValue({ user, loading });

describe('route guards', () => {
  it('redirects anonymous visitors to login', () => {
    as(null);
    renderWithProviders(ui, { route: '/admin' });
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('shows a spinner, not a redirect, while the session is being checked', () => {
    as(null, true);
    renderWithProviders(ui, { route: '/admin' });
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
  });

  it('keeps members out of the admin area', () => {
    as(makeUser());
    renderWithProviders(ui, { route: '/admin' });
    expect(screen.getByText('member page')).toBeInTheDocument();
  });

  it('keeps staff out of the member area and lets them into admin', () => {
    as(makeUser({ role: 'mentor' }));
    renderWithProviders(ui, { route: '/' });
    expect(screen.getByText('admin page')).toBeInTheDocument();
  });

  it('sends signed-in users away from guest pages', () => {
    as(makeUser());
    renderWithProviders(ui, { route: '/guest' });
    expect(screen.getByText('member page')).toBeInTheDocument();
  });
});
