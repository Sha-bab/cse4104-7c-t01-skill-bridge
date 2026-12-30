import { describe, expect, it, vi } from 'vitest';
import axios, { AxiosError } from 'axios';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { errorText } from '../services/api';

const apiMock = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('../services/api', async (orig) => ({
  ...(await orig<typeof import('../services/api')>()),
  api: apiMock,
  refresh: () => Promise.reject(new Error('no session')),
}));

import { AuthProvider } from '../context/AuthContext';
import Login from '../pages/Login';

const apiError = (status: number, error: object) =>
  new AxiosError('fail', String(status), undefined, undefined, { status, data: { success: false, error } } as any);

describe('login', () => {
  it('shows the admin\'s reason when the account is suspended', async () => {
    apiMock.post.mockRejectedValueOnce(apiError(403, { code: 'ACCOUNT_SUSPENDED', message: 'Your account is suspended.', details: { reason: 'Plagiarised notes' } }));
    render(<MemoryRouter><AuthProvider><Login /></AuthProvider></MemoryRouter>);
    await userEvent.type(await screen.findByLabelText(/email or student id/i), 'a@x.edu');
    await userEvent.type(screen.getByLabelText(/^password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Plagiarised notes');
  });
  it('shows and hides the password', async () => {
    render(<MemoryRouter><AuthProvider><Login /></AuthProvider></MemoryRouter>);
    const field = await screen.findByLabelText(/^password/i);
    expect(field).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: /show/i }));
    expect(field).toHaveAttribute('type', 'text');
  });
});

describe('errorText', () => {
  it('falls back to a friendly message when the server is unreachable', () => { expect(errorText(new Error('Network'))).toMatch(/could not reach the server/i); });
});

describe('refresh', () => {
  it('shares one refresh call between parallel requests', async () => {
    vi.resetModules();
    vi.doUnmock('../services/api');
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: { access_token: 't', user: { id: '1' } } } });
    const real = await import('../services/api');
    await Promise.all([real.refresh(), real.refresh(), real.refresh()]);
    expect(post).toHaveBeenCalledTimes(1);
    await real.refresh();
    expect(post).toHaveBeenCalledTimes(2); // a later call starts a new refresh
  });
});
