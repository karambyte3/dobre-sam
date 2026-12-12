import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import ElderHome from './pages/ElderHome.jsx';
import RelativeLayout from './pages/RelativeLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import History from './pages/History.jsx';
import Settings from './pages/Settings.jsx';

function homeFor(user) {
  if (!user) return '/login';
  return user.role === 'elder' ? '/elder' : '/dashboard';
}

function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeFor(user)} replace /> : <Login />} />
      <Route
        path="/elder"
        element={
          <RequireRole role="elder">
            <ElderHome />
          </RequireRole>
        }
      />
      <Route
        element={
          <RequireRole role="relative">
            <RelativeLayout />
          </RequireRole>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to={homeFor(user)} replace />} />
    </Routes>
  );
}
