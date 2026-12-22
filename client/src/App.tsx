import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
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
import { RealtimeProvider } from './context/Realtime';
import Status from './pages/Status';
import Notes from './pages/Notes';
import NoteDetail from './pages/NoteDetail';
import Upload from './pages/Upload';
import MyNotes from './pages/MyNotes';
import NoteApprovals from './pages/NoteApprovals';

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/admin/login" element={<Login admin />} />
          <Route element={<Layout />}><Route path="/" element={<Status />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/notes/upload" element={<Upload />} />
            <Route path="/notes/:id" element={<NoteDetail />} />
            <Route path="/ai" element={<AiAssistant />} />
            <Route path="/skills" element={<SkillExchange />} />
            <Route path="/skills/:id" element={<RequestDetail />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/my-notes" element={<MyNotes />} /></Route>
          <Route element={<Layout admin />}><Route path="/admin" element={<Verifications />} />
            <Route path="/admin/notes" element={<NoteApprovals />} /></Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </RealtimeProvider>
    </AuthProvider>
  );
}
