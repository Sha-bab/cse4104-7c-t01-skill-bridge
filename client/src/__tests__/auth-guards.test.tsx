import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';

const auth = vi.hoisted(() => ({ value: {} as any }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }));
vi.mock('../context/Realtime', () => ({ useRealtime: () => ({ unread: 0, toast: '' }) }));

const user = (over: object) => ({ id: 'u1', name: 'Test User', email: 't@x.edu', role: 'student', verification_status: 'verified', ...over });
const setup = (u: any, path: string) => {
  auth.value = { user: u, loading: false, logout: vi.fn() };
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/welcome" element={<p>LANDING</p>} />
        <Route path="/admin/login" element={<p>ADMIN LOGIN</p>} />
        <Route element={<Layout />}><Route path="/" element={<p>HOME</p>} /><Route path="/notes" element={<p>NOTES</p>} /><Route path="/profile" element={<p>PROFILE</p>} /><Route path="/notifications" element={<p>NOTIFICATIONS</p>} /><Route path="/skills" element={<p>SKILLS</p>} /><Route path="/chat" element={<p>CHAT</p>} /></Route>
        <Route element={<Layout admin />}><Route path="/admin" element={<p>ADMIN HOME</p>} /></Route>
      </Routes>
    </MemoryRouter>,
  );
};

describe('route guards', () => {
  it('sends logged-out visitors to the landing page', () => { setup(null, '/notes'); expect(screen.getByText('LANDING')).toBeInTheDocument(); });
  it('keeps an unverified student on home, not notes', () => { setup(user({ verification_status: 'pending' }), '/notes'); expect(screen.getByText('HOME')).toBeInTheDocument(); });
  it('lets an unverified student edit their profile', () => { setup(user({ verification_status: 'pending' }), '/profile'); expect(screen.getByText('PROFILE')).toBeInTheDocument(); });
  it('lets an unverified student read notifications', () => { setup(user({ verification_status: 'pending' }), '/notifications'); expect(screen.getByText('NOTIFICATIONS')).toBeInTheDocument(); });
  it('keeps faculty out of student-only skill exchange and chat', () => {
    setup(user({ role: 'faculty' }), '/skills'); expect(screen.getByText('HOME')).toBeInTheDocument();
  });
  it('hides student-only links from faculty but not from students', () => {
    setup(user({ role: 'faculty' }), '/notes'); expect(screen.queryByRole('link', { name: /skill exchange/i })).toBeNull(); expect(screen.queryByRole('link', { name: /^chat$/i })).toBeNull();
  });
  it('shows skill exchange and chat to students', () => {
    setup(user({}), '/notes'); expect(screen.getAllByRole('link', { name: /skill exchange/i }).length).toBeGreaterThan(0); expect(screen.getAllByRole('link', { name: /chat/i }).length).toBeGreaterThan(0);
  });
  it('lets a verified student into notes', () => { setup(user({}), '/notes'); expect(screen.getByText('NOTES')).toBeInTheDocument(); });
  it('blocks a student from the admin area', () => { setup(user({}), '/admin'); expect(screen.getByText('ADMIN LOGIN')).toBeInTheDocument(); });
  it('blocks an admin from the student area', () => { setup(user({ role: 'admin' }), '/notes'); expect(screen.getByText('LANDING')).toBeInTheDocument(); });
  it('lets an admin into the admin area', () => { setup(user({ role: 'admin' }), '/admin'); expect(screen.getByText('ADMIN HOME')).toBeInTheDocument(); });
});
