import { useEffect, useRef, useState } from 'react'; import { Link } from 'react-router-dom'; import { Loader2, MessageSquare, Send, Trash2 } from 'lucide-react';
import { api } from '../services/api'; import { Button, Card, Empty, ErrorBanner, PageHeader, Spinner, inputCls } from '../components/ui'; import { fmtDate, pct, platformLabel } from '../utils/format';
const CHIPS = ['Why did my top-performing post do better than the rest?', 'Suggest 5 ideas for future posts based on what works for me.', 'Generate 5 alternative headlines for my best-performing post.', 'Write a content outline for a new post similar to my top performer.', 'How can I improve engagement on my lowest-performing platform?'];
const desc = (c) => `"${c.title}" (${platformLabel(c.platform)}, ${fmtDate(c.publishedAt)}, engagement ${pct(c.engagementRate)}, likes ${c.metrics.likes}, comments ${c.metrics.comments}, shares ${c.metrics.shares}, reach ${c.metrics.impressions || c.metrics.views})`;
export default function Assistant() {
  const [items, setItems] = useState(null), [msgs, setMsgs] = useState([]), [text, setText] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [a, setA] = useState(''), [b, setB] = useState(''); const end = useRef();
  useEffect(() => { api.listContent({ limit: 100 }).then((r) => setItems(r.data)).catch((e) => { setErr(e.message); setItems([]); }); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);
  const send = async (q) => { q = q.trim(); if (!q || busy) return; setErr(''); setText(''); const history = msgs.map((m) => ({ role: m.role, text: m.text.slice(0, 4000) })); setMsgs((m) => [...m, { role: 'user', text: q }]); setBusy(true);
    try { const r = await api.chat({ question: q, history }); setMsgs((m) => [...m, { role: 'assistant', text: r.data.reply, demo: r.data.demo }]); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  if (!items) return <Spinner />;
  if (!items.length) return <><PageHeader title="AI Content Assistant" /><ErrorBanner message={err} /><Empty icon={MessageSquare} title="No content to chat about" text="The assistant answers using your stored content and analytics. Add some content first."><Link to="/library"><Button>Go to Content Library</Button></Link></Empty></>;
  const ca = items.find((c) => c._id === a), cb = items.find((c) => c._id === b);
  return (<>
    <PageHeader title="AI Content Assistant" subtitle="Ask questions grounded in your own content and metrics">{msgs.length > 0 && <Button variant="secondary" onClick={() => { setMsgs([]); setErr(''); }}><Trash2 className="h-4 w-4" />Clear chat</Button>}</PageHeader>
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="flex h-[34rem] flex-col !p-0 lg:col-span-2">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!msgs.length && <p className="py-12 text-center text-sm text-slate-500">Ask anything about your content, or pick a suggestion on the right.</p>}
          {msgs.map((m, i) => <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}><div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}>{m.text}{m.demo && <div className="mt-1 text-xs text-amber-600">Demo mode: no AI call made</div>}</div></div>)}
          {busy && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Thinking...</div>}<div ref={end} /></div>
        <div className="border-t p-3"><div className="mb-2"><ErrorBanner message={err} /></div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}><input aria-label="Message" maxLength={2000} className={inputCls} placeholder="Ask about your content..." value={text} onChange={(e) => setText(e.target.value)} /><Button disabled={busy || !text.trim()}><Send className="h-4 w-4" /></Button></form></div></Card>
      <div className="space-y-6"><Card><h3 className="mb-3 font-semibold">Suggestions</h3><div className="space-y-2">{CHIPS.map((c) => <button key={c} disabled={busy} onClick={() => send(c)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:opacity-50">{c}</button>)}</div></Card>
        <Card><h3 className="mb-3 font-semibold">Compare two posts</h3><div className="space-y-2">
          {[[a, setA, 'First post'], [b, setB, 'Second post']].map(([v, set, l]) => <select key={l} aria-label={l} className={inputCls} value={v} onChange={(e) => set(e.target.value)}><option value="">{l}</option>{items.map((c) => <option key={c._id} value={c._id}>{c.title.slice(0, 50)}</option>)}</select>)}
          <Button className="w-full" disabled={!ca || !cb || a === b || busy} onClick={() => send(`Compare these two pieces of content and explain which performed better and why: A = ${desc(ca)}; B = ${desc(cb)}.`)}>Compare</Button></div></Card></div></div>
  </>);
}
