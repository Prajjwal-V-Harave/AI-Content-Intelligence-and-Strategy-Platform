import { useCallback, useEffect, useState } from 'react'; import { Link } from 'react-router-dom'; import { CalendarPlus, Check, Loader2, Sparkles, Target } from 'lucide-react';
import { api } from '../services/api'; import { Button, Card, Empty, ErrorBanner, PageHeader, Spinner } from '../components/ui'; import { Chip } from '../components/AnalysisCharts'; import { nextWeekday, platformLabel } from '../utils/format';
const Sec = ({ title, children }) => <Card><h3 className="mb-3 font-semibold">{title}</h3>{children}</Card>;
const Row = ({ head, body, ev }) => <li className="py-2 text-sm"><div className="font-medium">{head}</div>{body && <div className="text-slate-600">{body}</div>}{ev && <div className="text-xs text-slate-400">Evidence: {ev}</div>}</li>;
export default function Recommendations() {
  const [recs, setRecs] = useState(null), [idx, setIdx] = useState(0), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [added, setAdded] = useState({}), [showEv, setShowEv] = useState(false);
  const load = useCallback(() => { setErr(''); api.listRecommendations().then((r) => setRecs(r.data)).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);
  const gen = async () => { setBusy(true); setErr(''); try { const r = await api.generateRecommendations(); setRecs((p) => [r.data, ...(p || [])]); setIdx(0); setAdded({}); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  const addCal = async (i, c) => { try { await api.createCalendar({ title: c.title, platform: ['instagram', 'youtube', 'linkedin', 'twitter'].includes(c.platform) ? c.platform : 'linkedin', category: c.category || 'General', plannedDate: nextWeekday(c.suggestedDay), status: 'planned' }); setAdded((a) => ({ ...a, [i]: true })); } catch (e) { setErr(e.message); } };
  if (!recs) return err ? <ErrorBanner message={err} onRetry={load} /> : <Spinner />;
  const rec = recs[idx], r = rec?.result;
  const btn = <Button onClick={gen} disabled={busy}>{busy ? <><Loader2 className="h-4 w-4 animate-spin" />Generating</> : <><Sparkles className="h-4 w-4" />{rec ? 'Regenerate' : 'Generate strategy'}</>}</Button>;
  return (<>
    <PageHeader title="Strategy Recommendations" subtitle="Evidence-based suggestions from your content and metrics">
      {recs.length > 1 && <select aria-label="History" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" value={idx} onChange={(e) => { setIdx(+e.target.value); setAdded({}); }}>{recs.map((x, i) => <option key={x._id} value={i}>{new Date(x.createdAt).toLocaleString()}{x.demo ? ' (demo)' : ''}</option>)}</select>}{btn}</PageHeader>
    <div className="mb-4"><ErrorBanner message={err} /></div>
    {!rec ? <Empty icon={Target} title="No strategy yet" text="Generate recommendations from your stored content. You need at least 3 content items; analysing them first gives richer results."><Link to="/library"><Button variant="secondary">Content Library</Button></Link>{btn}</Empty> : (<div className="space-y-6">
      {rec.demo && <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">DEMO MODE: rule-based recommendations computed from your data, no AI. Add GEMINI_API_KEY for AI-written strategy.</div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Sec title="Recommended topics"><ul className="divide-y">{r.topics.map((t, i) => <Row key={i} head={t.topic} body={t.reason} />)}</ul></Sec>
        <Sec title="Suggested keywords">{r.keywords.length ? <ul className="divide-y">{r.keywords.map((k, i) => <Row key={i} head={<Chip>{k.keyword}</Chip>} body={k.reason} />)}</ul> : <p className="text-sm text-slate-500">Analyse more content so keywords repeat across posts.</p>}</Sec>
        <Sec title="Content improvements"><ul className="divide-y">{r.improvements.map((x, i) => <Row key={i} head={x.suggestion} ev={x.evidence} />)}</ul></Sec>
        <Sec title="Platform recommendations"><ul className="divide-y">{r.platformTips.map((x, i) => <Row key={i} head={`${platformLabel(x.platform)}: ${x.tip}`} ev={x.evidence} />)}</ul></Sec>
        <Sec title="Best-performing patterns"><ul className="list-disc space-y-1.5 pl-5 text-sm">{r.patterns.map((p, i) => <li key={i}>{p}</li>)}</ul></Sec>
        <Sec title="Suggested posting frequency"><ul className="divide-y">{r.postingFrequency.map((x, i) => <Row key={i} head={`${platformLabel(x.platform)}: ${x.postsPerWeek} posts/week`} body={x.rationale} />)}</ul></Sec></div>
      <Sec title="Content calendar ideas"><ul className="divide-y">{r.calendarIdeas.map((c, i) => (<li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm"><div><div className="font-medium">{c.title}</div><div className="text-xs text-slate-500">{platformLabel(c.platform)} - {c.category} - suggested {c.suggestedDay}</div></div>
        <Button variant="secondary" disabled={added[i]} onClick={() => addCal(i, c)}>{added[i] ? <><Check className="h-4 w-4" />Added</> : <><CalendarPlus className="h-4 w-4" />Add to calendar</>}</Button></li>))}</ul></Sec>
      <Card><button className="text-sm font-medium text-indigo-600" onClick={() => setShowEv(!showEv)}>{showEv ? 'Hide' : 'Show'} the data this was based on</button>{showEv && <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">{JSON.stringify(rec.evidence, null, 2)}</pre>}</Card></div>)}
  </>);
}
