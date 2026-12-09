import { Navigate, Route, Routes } from 'react-router-dom'; import { useAuth } from './hooks/useAuth'; import { Spinner } from './components/ui'; import AppLayout from './layouts/AppLayout'; import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard'; import Library from './pages/Library'; import Analysis from './pages/Analysis'; import Insights from './pages/Insights'; import Recommendations from './pages/Recommendations'; import Assistant from './pages/Assistant'; import Calendar from './pages/Calendar'; import Settings from './pages/Settings';
export default function App() {
  const { user, loading } = useAuth(); if (loading) return <Spinner />;
  if (!user) return <Routes><Route path="*" element={<AuthPage />} /></Routes>;
  return (<Routes><Route element={<AppLayout />}><Route index element={<Dashboard />} /><Route path="library" element={<Library />} /><Route path="analysis" element={<Analysis />} /><Route path="insights" element={<Insights />} />
    <Route path="recommendations" element={<Recommendations />} /><Route path="assistant" element={<Assistant />} /><Route path="calendar" element={<Calendar />} /><Route path="settings" element={<Settings />} /></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes>);
}
