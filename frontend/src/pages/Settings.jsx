import { useEffect, useState } from 'react'; import { Download, RefreshCw } from 'lucide-react'; import { api } from '../services/api'; import { useAuth } from '../hooks/useAuth'; import { Button, Card, PageHeader } from '../components/ui'; import { PLATFORMS } from '../utils/format';
const Row = ({ k, v }) => <div className="flex justify-between gap-4 border-b py-2.5 text-sm last:border-0"><span className="text-slate-500">{k}</span><span className="text-right font-medium">{v}</span></div>;
export default function Settings() {
  const { user, logout } = useAuth(); const [h, setH] = useState(null), [err, setErr] = useState(false), [busy, setBusy] = useState(false);
  const check = () => { setBusy(true); setErr(false); api.health().then((r) => setH(r.data)).catch(() => { setH(null); setErr(true); }).finally(() => setBusy(false)); };
  useEffect(check, []);
  return (<><PageHeader title="Settings" subtitle="Account and system status" />
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><h3 className="mb-2 font-semibold">Account</h3><Row k="Name" v={user.name || '-'} /><Row k="Email" v={user.email} /><div className="mt-4"><Button variant="secondary" onClick={logout}>Sign out</Button></div></Card>
      <Card><div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">System status</h3><Button variant="secondary" onClick={check} disabled={busy}><RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />Check</Button></div>
        <Row k="API server" v={h ? <span className="text-emerald-600">Online</span> : err ? <span className="text-rose-600">Unreachable</span> : '...'} /><Row k="API base URL" v={import.meta.env.VITE_API_URL || '/api'} />
        <Row k="AI mode" v={h ? (h.demoMode ? <span className="text-amber-600">Demo (mock analysis)</span> : <span className="text-emerald-600">Gemini connected</span>) : '-'} />
        {h?.demoMode && <p className="mt-3 text-xs text-slate-500">Set GEMINI_API_KEY in backend/.env and restart the backend to enable real AI analysis. The key stays on the server and is never sent to the browser.</p>}</Card>
      <Card><h3 className="mb-2 font-semibold">Sample datasets</h3><p className="mb-3 text-sm text-slate-500">Download and import them in the Content Library.</p><div className="flex flex-wrap gap-2">{PLATFORMS.map((p) => <a key={p.value} href={`/samples/${p.value}.csv`} download><Button variant="secondary"><Download className="h-4 w-4" />{p.label}</Button></a>)}</div></Card>
      <Card><h3 className="mb-2 font-semibold">About</h3><p className="text-sm text-slate-600">Data comes only from CSV files and manual entries. There are no live social-media integrations. Metrics are calculated in code; AI is used for analysis and recommendations only.</p></Card></div></>);
}
