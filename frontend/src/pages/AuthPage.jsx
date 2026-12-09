import { useState } from 'react'; import { Sparkles } from 'lucide-react'; import { useAuth } from '../hooks/useAuth'; import { Button, Card, ErrorBanner, Field, inputCls } from '../components/ui';
export default function AuthPage() {
  const { login, register } = useAuth(); const [mode, setMode] = useState('login'); const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true);
    try { mode === 'login' ? await login({ email: f.email, password: f.password }) : await register(f); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-900 p-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 flex items-center gap-2"><Sparkles className="h-6 w-6 text-indigo-600" /><h1 className="text-xl font-semibold">AI Content Intelligence</h1></div>
        <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
          {['login', 'register'].map((m) => <button key={m} onClick={() => { setMode(m); setErr(''); }} className={`rounded-md py-1.5 ${mode === m ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{m === 'login' ? 'Sign in' : 'Create account'}</button>)}</div>
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && <Field label="Name"><input required className={inputCls} value={f.name} onChange={set('name')} /></Field>}
          <Field label="Email"><input required type="email" className={inputCls} value={f.email} onChange={set('email')} /></Field>
          <Field label="Password"><input required type="password" minLength={mode === 'register' ? 8 : 1} className={inputCls} value={f.password} onChange={set('password')} /></Field>
          {mode === 'register' && <p className="text-xs text-slate-500">At least 8 characters.</p>}
          <ErrorBanner message={err} /><Button className="w-full" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</Button>
        </form>
      </Card>
    </div>);
}
