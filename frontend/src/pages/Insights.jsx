import { useCallback, useEffect, useState } from 'react'; import { Link } from 'react-router-dom'; import { Lightbulb } from 'lucide-react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../services/api'; import { Button, Card, Empty, ErrorBanner, PageHeader, Spinner } from '../components/ui'; import { CategoryChart, Chip, SentimentChart } from '../components/AnalysisCharts'; import { fmtDate, platformLabel } from '../utils/format';
function pearson(pts) { const n = pts.length; if (n < 3) return null; const mx = pts.reduce((t, p) => t + p.quality, 0) / n, my = pts.reduce((t, p) => t + p.engagementRate, 0) / n;
  let sxy = 0, sxx = 0, syy = 0; pts.forEach((p) => { sxy += (p.quality - mx) * (p.engagementRate - my); sxx += (p.quality - mx) ** 2; syy += (p.engagementRate - my) ** 2; }); return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null; }
export default function Insights() {
  const [d, setD] = useState(null), [rec, setRec] = useState(null), [err, setErr] = useState('');
  const load = useCallback(() => { setErr(''); Promise.all([api.analyses(), api.listRecommendations()]).then(([a, r]) => { setD(a); setRec(r.data[0] || null); }).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);
  if (err) return <ErrorBanner message={err} onRetry={load} />; if (!d) return <Spinner />;
  const s = d.summary;
  if (!s.analysedCount) return <><PageHeader title="AI Insights" /><Empty icon={Lightbulb} title="No analysed content yet" text="Insights are built from AI analysis of your content. Run analysis on a few items first."><Link to="/analysis"><Button>Go to Content Analysis</Button></Link></Empty></>;
  const r = pearson(s.scatter), dom = Object.entries(s.sentiment).sort((a, b) => b[1] - a[1])[0];
  const facts = [`${s.analysedCount} analysed posts have an average quality score of ${s.avgQuality}/10.`, `Most common sentiment: ${dom[0]} (${dom[1]} of ${s.analysedCount} posts).`, s.categories[0] && `Most frequent category: ${s.categories[0].name} (${s.categories[0].count} posts).`,
    r == null ? 'Analyse at least 3 posts to see how quality relates to engagement.' : `Quality score vs engagement rate correlation: ${r.toFixed(2)} (${Math.abs(r) < 0.3 ? 'weak' : Math.abs(r) < 0.6 ? 'moderate' : 'strong'} ${r >= 0 ? 'positive' : 'negative'}).`].filter(Boolean);
  return (<>
    <PageHeader title="AI Insights" subtitle="Patterns across your analysed content"><Link to="/recommendations"><Button variant="secondary">View strategy</Button></Link></PageHeader>
    <Card className="mb-6"><h3 className="mb-2 font-semibold">Key findings <span className="text-xs font-normal text-slate-400">(calculated from your data)</span></h3><ul className="list-disc space-y-1 pl-5 text-sm">{facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
      {rec && <><h4 className="mb-1 mt-4 text-sm font-semibold">Patterns from latest strategy {rec.demo && <span className="text-xs font-normal text-amber-600">(demo mode)</span>}</h4><ul className="list-disc space-y-1 pl-5 text-sm">{rec.result.patterns.map((p, i) => <li key={i}>{p}</li>)}</ul></>}</Card>
    <div className="grid gap-6 lg:grid-cols-2">
      <Card><h3 className="mb-3 font-semibold">Sentiment distribution</h3><SentimentChart summary={s} /></Card>
      <Card><h3 className="mb-3 font-semibold">Category distribution</h3><CategoryChart summary={s} /></Card>
      <Card><h3 className="mb-3 font-semibold">Top topics</h3>{s.topics.length ? <CategoryChart summary={s} data={s.topics} color="#10b981" /> : <p className="text-sm text-slate-500">No topics extracted.</p>}</Card>
      <Card><h3 className="mb-3 font-semibold">Quality score vs engagement rate</h3><div className="h-60"><ResponsiveContainer><ScatterChart><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis type="number" dataKey="quality" name="Quality" domain={[0, 10]} fontSize={12} /><YAxis type="number" dataKey="engagementRate" name="Engagement %" fontSize={12} /><Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v, n) => [v, n]} labelFormatter={() => ''} />
        <Scatter data={s.scatter} fill="#4f46e5" /></ScatterChart></ResponsiveContainer></div></Card></div>
    <Card className="mt-6"><h3 className="mb-3 font-semibold">Frequent keywords</h3><div className="flex flex-wrap gap-1.5">{s.keywords.map((k) => <Chip key={k.name}>{k.name} ({k.count})</Chip>)}</div></Card>
    <Card className="mt-6 overflow-x-auto !p-0"><h3 className="p-5 pb-3 font-semibold">Recent analysis history</h3><table className="w-full text-left text-sm"><thead className="border-y bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Content', 'Platform', 'Category', 'Sentiment', 'Quality', 'Analysed'].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
      <tbody className="divide-y">{d.data.slice(0, 10).map((x) => <tr key={x._id}><td className="max-w-xs truncate px-4 py-2.5 font-medium">{x.content.title}</td><td className="px-4 py-2.5">{platformLabel(x.content.platform)}</td><td className="px-4 py-2.5">{x.result.category}</td>
        <td className="px-4 py-2.5">{x.result.sentiment.label}</td><td className="px-4 py-2.5">{x.result.quality.score}/10</td><td className="px-4 py-2.5">{fmtDate(x.createdAt)}{x.demo ? ' (demo)' : ''}</td></tr>)}</tbody></table></Card>
  </>);
}
