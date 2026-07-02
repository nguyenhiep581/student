import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { LoginPage } from './login';
import { renderWithProviders } from '@/test/utils';
import { authApi } from '@/api';

// Mock the auth API so login() resolves without a network call.
vi.mock('@/api', () => ({
  authApi: {
    login: vi.fn().mockResolvedValue({
      user: { id: 1, email: 'admin@example.com', role: 'ADMIN' },
      tokens: { accessToken: 'a', refreshToken: 'r', expiresIn: 900 },
    }),
    logout: vi.fn(),
    me: vi.fn().mockRejectedValue(new Error('no session')),
  },
}));

// Mock the token store so it doesn't touch real localStorage state expectations.
vi.mock('@/lib/api-client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api-client')>('@/lib/api-client');
  return {
    ...actual,
    tokenStore: { ...actual.tokenStore, set: vi.fn(), clear: vi.fn() },
    getApiErrorMessage: (e: unknown) => (e as Error)?.message ?? 'error',
  };
});

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the heading and demo credentials', () => {
    renderWithProviders(<LoginPage />, { withRouter: true, withAuth: true });
    expect(screen.getByText('Student Management System')).toBeInTheDocument();
    expect(screen.getByText(/Demo credentials/)).toBeInTheDocument();
  });

  it('pre-fills the admin demo credentials', () => {
    renderWithProviders(<LoginPage />, { withRouter: true, withAuth: true });
    expect(screen.getByLabelText(/Email/i)).toHaveValue('admin@example.com');
    expect(screen.getByLabelText(/Password/i)).toHaveValue('Admin@123');
  });

  it('calls authApi.login with the form values on submit', async () => {
    renderWithProviders(<LoginPage />, { withRouter: true, withAuth: true });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith('admin@example.com', 'Admin@123');
    });
  });

  it('shows a validation error when fields are emptied', async () => {
    renderWithProviders(<LoginPage />, { withRouter: true, withAuth: true });

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    // Zod resolver surfaces a required message for the email field.
    await waitFor(() => {
      expect(screen.getByText(/Invalid email address/)).toBeInTheDocument();
    });
  });
});
