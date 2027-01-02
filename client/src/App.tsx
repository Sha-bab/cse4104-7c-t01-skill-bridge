import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RealtimeProvider } from './context/Realtime';
import Layout from './components/Layout';
import Login from './pages/Login';
import Verifications from './pages/Verifications';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import AiAssistant from './pages/AiAssistant';
import SkillExchange from './pages/SkillExchange';
import RequestDetail from './pages/RequestDetail';
import Chat from './pages/Chat';
import Notifications from './pages/Notifications';
import AdminUsers from './pages/AdminUsers';
import AdminCourses from './pages/AdminCourses';
import AdminDashboard from './pages/AdminDashboard';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import Landing from './pages/Landing';
import AiHistory from './pages/AiHistory';
import CreateRequest from './pages/CreateRequest';
import Status from './pages/Status';
import Notes from './pages/Notes';
import NoteDetail from './pages/NoteDetail';
import Upload from './pages/Upload';
import MyNotes from './pages/MyNotes';
import NoteApprovals from './pages/NoteApprovals';

function Home() {
  return useAuth().user?.verification_status === 'verified' ? <Dashboard /> : <Status />;
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/welcome" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/admin/login" element={<Login admin />} />
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/users/:id" element={<PublicProfile />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/notes/upload" element={<Upload />} />
              <Route path="/notes/:id" element={<NoteDetail />} />
              <Route path="/ai" element={<AiAssistant />} />
              <Route path="/ai/history" element={<AiHistory />} />
              <Route path="/skills" element={<SkillExchange />} />
              <Route path="/skills/new" element={<CreateRequest />} />
              <Route path="/skills/:id" element={<RequestDetail />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/my-notes" element={<MyNotes />} />
            </Route>
            <Route element={<Layout admin />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/verifications" element={<Verifications />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/courses" element={<AdminCourses />} />
              <Route path="/admin/notes" element={<NoteApprovals />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </RealtimeProvider>
    </AuthProvider>
  );
}
