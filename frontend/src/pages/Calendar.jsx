import { useCallback, useEffect, useMemo, useState } from 'react'; import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { api } from '../services/api'; import { Button, Card, ErrorBanner, Field, PageHeader, inputCls } from '../components/ui'; import { PLATFORMS, platformLabel, ymd } from '../utils/format';
const STATUS = { planned: 'bg-amber-100 text-amber-800', drafted: 'bg-sky-100 text-sky-800', published: 'bg-emerald-100 text-emerald-800' };
const grid = (y, m) => { const f = new Date(Date.UTC(y, m, 1)), s = new Date(f); s.setUTCDate(1 - ((f.getUTCDay() + 6) % 7)); return Array.from({ length: 42 }, (_, i) => { const d = new Date(s); d.setUTCDate(s.getUTCDate() + i); return d; }); };
function EntryForm({ entry, date, onClose, onDone }) {
  const [f, setF] = useState(entry ? { ...entry, plannedDate: entry.plannedDate.slice(0, 10) } : { title: '', description: '', platform: 'instagram', category: 'General', plannedDate: date, status: 'planned' }); const [err, setErr] = useState(''), [busy, setBusy] = useState(false); const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => { e.preventDefault(); setBusy(true); setErr(''); const b = { title: f.title, description: f.description, platform: f.platform, category: f.category, plannedDate: f.plannedDate, status: f.status };
    try { entry ? await api.updateCalendar(entry._id, b) : await api.createCalendar(b); onDone(); } catch (x) { setErr(x.message); setBusy(false); } };
  const del = async () => { if (!window.confirm('Delete this entry?')) return; try { await api.deleteCalendar(entry._id); onDone(); } catch (x) { setErr(x.message); } };
  return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><Card className="max-h-[90vh] w-full max-w-md overflow-y-auto"><div className="mb-4 flex justify-between"><h2 className="text-lg font-semibold">{entry ? 'Edit content idea' : 'New content idea'}</h2><button aria-label="Close" onClick={onClose}><X className="h-5 w-5" /></button></div>
    <form onSubmit={save} className="space-y-3"><Field label="Title"><input required className={inputCls} value={f.title} onChange={set('title')} /></Field><Field label="Notes"><textarea rows={3} className={inputCls} value={f.description} onChange={set('description')} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Platform"><select className={inputCls} value={f.platform} onChange={set('platform')}>{PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></Field><Field label="Category"><input className={inputCls} value={f.category} onChange={set('category')} /></Field>
        <Field label="Publish date"><input required type="date" className={inputCls} value={f.plannedDate} onChange={set('plannedDate')} /></Field><Field label="Status"><select className={inputCls} value={f.status} onChange={set('status')}>{Object.keys(STATUS).map((s) => <option key={s} value={s}>{s}</option>)}</select></Field></div>
      <ErrorBanner message={err} /><div className="flex justify-between"><div>{entry && <Button type="button" variant="danger" onClick={del}>Delete</Button>}</div><div className="flex gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></div></div></form></Card></div>);
}
export default function Calendar() {
  const today = new Date(); const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() }), [entries, setEntries] = useState([]), [err, setErr] = useState(''), [loading, setLoading] = useState(true), [sel, setSel] = useState(ymd(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())))), [form, setForm] = useState(null), [fs, setFs] = useState(''), [fp, setFp] = useState('');
  const days = useMemo(() => grid(ym.y, ym.m), [ym]);
  const load = useCallback(() => { setLoading(true); setErr(''); api.listCalendar({ from: ymd(days[0]), to: ymd(days[41]) + 'T23:59:59.999Z' }).then((r) => setEntries(r.data)).catch((e) => setErr(e.message)).finally(() => setLoading(false)); }, [days]);
  useEffect(load, [load]);
  const shown = entries.filter((e) => (!fs || e.status === fs) && (!fp || e.platform === fp)), by = {}; shown.forEach((e) => (by[e.plannedDate.slice(0, 10)] ||= []).push(e));
  const go = (n) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const done = () => { setForm(null); load(); }, counts = Object.keys(STATUS).map((s) => [s, entries.filter((e) => e.status === s).length]), selList = by[sel] || [];
  return (<>
    <PageHeader title="Content Calendar" subtitle="Plan, draft and track upcoming content"><select aria-label="Status filter" className={inputCls + ' !w-auto'} value={fs} onChange={(e) => setFs(e.target.value)}><option value="">All statuses</option>{Object.keys(STATUS).map((s) => <option key={s}>{s}</option>)}</select>
      <select aria-label="Platform filter" className={inputCls + ' !w-auto'} value={fp} onChange={(e) => setFp(e.target.value)}><option value="">All platforms</option>{PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
      <Button onClick={() => setForm({ date: sel })}><Plus className="h-4 w-4" />New idea</Button></PageHeader>
    <div className="mb-4"><ErrorBanner message={err} onRetry={load} /></div>
    <div className="grid gap-6 xl:grid-cols-4"><Card className={`xl:col-span-3 ${loading ? 'opacity-60' : ''}`}>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{new Date(ym.y, ym.m).toLocaleString('en', { month: 'long', year: 'numeric' })}</h2><div className="flex gap-2"><Button variant="secondary" aria-label="Previous month" onClick={() => go(-1)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="secondary" onClick={() => { setYm({ y: today.getFullYear(), m: today.getMonth() }); }}>Today</Button><Button variant="secondary" aria-label="Next month" onClick={() => go(1)}><ChevronRight className="h-4 w-4" /></Button></div></div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-slate-200 text-xs">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="bg-slate-50 py-1.5 text-center font-medium text-slate-500">{d}</div>)}
        {days.map((d) => { const k = ymd(d), list = by[k] || [], out = d.getUTCMonth() !== ym.m; return (
          <button key={k} onClick={() => setSel(k)} className={`min-h-16 bg-white p-1 text-left align-top sm:min-h-24 ${out ? 'opacity-40' : ''} ${sel === k ? 'ring-2 ring-inset ring-indigo-500' : 'hover:bg-slate-50'}`}>
            <div className="mb-1 text-[11px] font-medium text-slate-600">{d.getUTCDate()}</div>{list.slice(0, 2).map((e) => <div key={e._id} className={`mb-0.5 truncate rounded px-1 py-0.5 text-[10px] ${STATUS[e.status]}`}>{e.title}</div>)}{list.length > 2 && <div className="text-[10px] text-slate-500">+{list.length - 2} more</div>}</button>); })}</div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">{counts.map(([s, n]) => <span key={s} className={`rounded-full px-2 py-0.5 ${STATUS[s]}`}>{s}: {n}</span>)}<span>in this view</span></div></Card>
      <Card><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">{new Date(sel + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })}</h3><Button variant="secondary" onClick={() => setForm({ date: sel })}><Plus className="h-4 w-4" /></Button></div>
        {selList.length ? <ul className="space-y-2">{selList.map((e) => <li key={e._id}><button className="w-full rounded-lg border p-3 text-left text-sm hover:bg-slate-50" onClick={() => setForm({ entry: e })}><div className="font-medium">{e.title}</div><div className="mt-1 flex items-center gap-2 text-xs text-slate-500"><span className={`rounded-full px-2 py-0.5 ${STATUS[e.status]}`}>{e.status}</span>{platformLabel(e.platform)} - {e.category}</div></button></li>)}</ul>
          : <p className="py-8 text-center text-sm text-slate-500">Nothing planned for this day.</p>}</Card></div>
    {form && <EntryForm entry={form.entry} date={form.date} onClose={() => setForm(null)} onDone={done} />}
  </>);
}
