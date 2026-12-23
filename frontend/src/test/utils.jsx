import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { ThemeProvider } from '../context/ThemeContext';

export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export const makeUser = (overrides = {}) => ({
  id: 'u1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com',
  role: 'member', status: 'active', learningLevel: 'beginner', joinedAt: '2026-01-10T00:00:00.000Z',
  mentorPermissions: { canPublishChallenges: false },
  ...overrides,
});
