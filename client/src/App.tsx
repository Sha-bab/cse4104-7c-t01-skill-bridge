import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Verifications from './pages/Verifications';

function Home() {
  const { user } = useAuth();
  const status = user?.verification_status;
  return (
    <div className="card">
      <h1>Hello, {user?.name}</h1>
      <p>{status === 'verified' ? 'Your account is verified.' : status === 'rejected' ? 'Your ID check was rejected.' : 'Your ID check is pending.'}</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<Login admin />} />
          <Route element={<Layout />}><Route path="/" element={<Home />} /></Route>
          <Route element={<Layout admin />}><Route path="/admin" element={<Verifications />} /></Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
