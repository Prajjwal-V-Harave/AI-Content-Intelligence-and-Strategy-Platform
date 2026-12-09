import { useCallback, useEffect, useMemo, useState } from 'react'; import { Link } from 'react-router-dom'; import { Loader2, ScanSearch, Sparkles } from 'lucide-react';
import { api } from '../services/api'; import { Button, Card, Empty, ErrorBanner, PageHeader, Spinner, inputCls } from '../components/ui'; import { Chip } from '../components/AnalysisCharts'; import { platformLabel } from '../utils/format';
const Block = ({ title, children }) => <div><h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h4>{children}</div>;
function View({ a }) {
  const r = a.result, tone = { positive: 'bg-emerald-50 text-emerald-700', neutral: 'bg-slate-100 text-slate-700', negative: 'bg-rose-50 text-rose-700' }[r.sentiment.label];
  return (<div className="space-y-5">
    {a.demo && <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">DEMO MODE: mock analysis. Add GEMINI_API_KEY in backend/.env for real AI analysis.</div>}
    <Block title="Summary"><p className="text-sm">{r.summary}</p></Block>
    <div className="grid gap-5 sm:grid-cols-3">
      <Block title="Sentiment"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{r.sentiment.label} ({r.sentiment.score})</span></Block>
      <Block title="Category"><Chip>{r.category}</Chip></Block>
      <Block title="Quality score"><div className="text-2xl font-semibold">{r.quality.score}<span className="text-sm text-slate-400">/10</span></div></Block></div>
    <Block title="Keywords"><div className="flex flex-wrap gap-1.5">{r.keywords.map((k) => <Chip key={k}>{k}</Chip>)}{!r.keywords.length && '-'}</div></Block>
    <Block title="Topics"><div className="flex flex-wrap gap-1.5">{r.topics.map((k) => <Chip key={k}>{k}</Chip>)}{!r.topics.length && '-'}</div></Block>
    <Block title={`Audience relevance - ${r.audienceRelevance.score}/10`}><p className="text-sm"><b>{r.audienceRelevance.audience}.</b> {r.audienceRelevance.reasoning}</p></Block>
    <div className="grid gap-5 sm:grid-cols-2"><Block title="Strengths"><ul className="list-disc pl-5 text-sm">{r.quality.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul></Block>
      <Block title="Weaknesses"><ul className="list-disc pl-5 text-sm">{r.quality.weaknesses.map((x, i) => <li key={i}>{x}</li>)}</ul></Block></div>
    <Block title="Tone & style"><p className="text-sm">{r.tone.tone} - {r.tone.style}</p></Block>
    <p className="text-xs text-slate-400">Model: {a.model} - {new Date(a.createdAt).toLocaleString()}</p></div>);
}
export default function Analysis() {
  const [items, setItems] = useState(null), [rows, setRows] = useState([]), [sel, setSel] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(null), [bulk, setBulk] = useState(null), [search, setSearch] = useState('');
  const load = useCallback(async () => { setErr(''); try { const [c, a] = await Promise.all([api.listContent({ limit: 100 }), api.analyses()]); setItems(c.data); setRows(a.data); setSel((s) => s || c.data[0]?._id || null); } catch (e) { setErr(e.message); } }, []);
  useEffect(() => { load(); }, [load]);
  const latest = useMemo(() => { const m = {}; rows.forEach((r) => { if (!m[r.content._id]) m[r.content._id] = r; }); return m; }, [rows]);
  const run = async (id) => { setBusy(id); setErr(''); try { await api.analyze(id); await load(); } catch (e) { setErr(e.message); } finally { setBusy(null); } };
  const runAll = async () => { const todo = items.filter((c) => !latest[c._id]); setErr('');
    for (let i = 0; i < todo.length; i++) { setBulk({ i: i + 1, n: todo.length }); try { await api.analyze(todo[i]._id); } catch (e) { setErr(`Stopped at "${todo[i].title}": ${e.message}`); break; } }
    setBulk(null); load(); };
  if (!items) return err ? <ErrorBanner message={err} onRetry={load} /> : <Spinner />;
  if (!items.length) return <><PageHeader title="Content Analysis" /><Empty icon={ScanSearch} title="Nothing to analyse" text="Add or import content first, then run AI analysis on it."><Link to="/library"><Button>Go to Content Library</Button></Link></Empty></>;
  const list = items.filter((c) => c.title.toLowerCase().includes(search.toLowerCase())), cur = items.find((c) => c._id === sel), a = latest[sel], todo = items.filter((c) => !latest[c._id]).length;
  return (<>
    <PageHeader title="Content Analysis" subtitle="Summary, sentiment, topics, quality and tone for each piece of content">
      <Button onClick={runAll} disabled={!!bulk || !todo}>{bulk ? <><Loader2 className="h-4 w-4 animate-spin" />Analysing {bulk.i}/{bulk.n}</> : <><Sparkles className="h-4 w-4" />Analyse all unanalysed ({todo})</>}</Button></PageHeader>
    <div className="mb-4"><ErrorBanner message={err} /></div>
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="!p-3 lg:col-span-2"><input aria-label="Filter content" placeholder="Filter content" className={inputCls + ' mb-2'} value={search} onChange={(e) => setSearch(e.target.value)} />
        <ul className="max-h-[32rem] space-y-1 overflow-y-auto">{list.map((c) => (<li key={c._id}><button onClick={() => setSel(c._id)} className={`w-full rounded-lg px-3 py-2 text-left text-sm ${sel === c._id ? 'bg-indigo-50 ring-1 ring-indigo-200' : 'hover:bg-slate-50'}`}>
          <div className="truncate font-medium">{c.title}</div><div className="flex justify-between text-xs text-slate-500"><span>{platformLabel(c.platform)}</span><span>{latest[c._id] ? 'Analysed' : 'Not analysed'}</span></div></button></li>))}
          {!list.length && <li className="p-4 text-center text-sm text-slate-500">No matches</li>}</ul>{items.length === 100 && <p className="mt-2 text-center text-xs text-slate-400">Showing the latest 100 items</p>}</Card>
      <Card className="lg:col-span-3">{cur && (<><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="font-semibold">{cur.title}</h2><p className="text-xs text-slate-500">{platformLabel(cur.platform)}</p></div>
        <Button onClick={() => run(cur._id)} disabled={busy === cur._id || !!bulk}>{busy === cur._id ? <><Loader2 className="h-4 w-4 animate-spin" />Analysing</> : a ? 'Re-run analysis' : 'Run analysis'}</Button></div>
        {a ? <View a={a} /> : <p className="py-10 text-center text-sm text-slate-500">This content hasn't been analysed yet.</p>}</>)}</Card></div>
  </>);
}
