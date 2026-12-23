import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import Login from './Login';
import { AuthProvider } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getToken } from '../../services/tokenStorage';
import { renderWithProviders, makeUser } from '../../test/utils';

vi.mock('../../services/authService', () => ({
  authService: { login: vi.fn(), me: vi.fn(), logout: vi.fn() },
}));

const ui = (
  <AuthProvider>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<p>member home</p>} />
      <Route path="/admin" element={<p>admin home</p>} />
    </Routes>
  </AuthProvider>
);

beforeEach(() => vi.clearAllMocks());

describe('Login', () => {
  it('shows validation errors and does not call the API for empty input', async () => {
    renderWithProviders(ui, { route: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('signs a member in, stores the token and goes to the member dashboard', async () => {
    authService.login.mockResolvedValue({ user: makeUser(), token: 'jwt-token' });
    renderWithProviders(ui, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'Ada@Example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rdTest');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('member home')).toBeInTheDocument();
    expect(authService.login).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'Passw0rdTest' });
    expect(getToken()).toBe('jwt-token');
  });

  it('sends staff to the admin area', async () => {
    authService.login.mockResolvedValue({ user: makeUser({ role: 'admin' }), token: 't' });
    renderWithProviders(ui, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rdTest');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('admin home')).toBeInTheDocument();
  });

  it("shows the server's message when the account is pending approval", async () => {
    authService.login.mockRejectedValue({
      response: { status: 403, data: { error: { code: 'ACCOUNT_PENDING', message: 'Your account is waiting for approval by an administrator.' } } },
    });
    renderWithProviders(ui, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rdTest');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('waiting for approval'));
    expect(getToken()).toBeNull();
  });
});
