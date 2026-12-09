import { useCallback, useEffect, useState } from 'react'; import { Link } from 'react-router-dom'; import { BarChart3 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import { api } from '../services/api'; import { Button, Card, Empty, ErrorBanner, PageHeader, Spinner, inputCls } from '../components/ui';
import { SentimentChart, CategoryChart } from '../components/AnalysisCharts'; import { compact, fmtDate, pct, platformColor, platformLabel } from '../utils/format';
const METRICS = { avgEngagementRate: 'Avg engagement rate (%)', count: 'Posts published', likes: 'Likes', comments: 'Comments', shares: 'Shares' };
const Stat = ({ label, value, sub }) => <Card><div className="text-sm text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold">{value}</div>{sub && <div className="text-xs text-slate-400">{sub}</div>}</Card>;
const PostList = ({ title, posts }) => (
  <Card><h3 className="mb-3 font-semibold">{title}</h3><ul className="divide-y">{posts.map((p) => (
    <li key={p._id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><div className="min-w-0"><div className="truncate font-medium">{p.title}</div>
      <div className="text-xs text-slate-500">{platformLabel(p.platform)} - {fmtDate(p.publishedAt)}</div></div><span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{pct(p.engagementRate)}</span></li>))}</ul></Card>);
export default function Dashboard() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [extra, setExtra] = useState({}); const [metric, setMetric] = useState('avgEngagementRate');
  const load = useCallback(() => { setErr(''); api.overview().then((r) => setData(r.data)).catch((e) => setErr(e.message)); Promise.allSettled([api.analyses(), api.listRecommendations()]).then(([a, r]) => setExtra({ a: a.value, r: r.value?.data?.[0] })); }, []);
  useEffect(load, [load]);
  if (err) return <ErrorBanner message={err} onRetry={load} />; if (!data) return <Spinner />;
  const t = data.totals;
  if (!t.count) return <><PageHeader title="Dashboard" /><Empty icon={BarChart3} title="No content yet" text="Upload a CSV or add content in the Content Library to see analytics here."><Link to="/library"><Button>Go to Content Library</Button></Link></Empty></>;
  return (<>
    <PageHeader title="Dashboard" subtitle="Performance computed from your uploaded data" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Total content" value={t.count} /><Stat label="Avg engagement rate" value={pct(t.avgEngagementRate)} />
      <Stat label="Likes / comments / shares" value={`${compact(t.likes)} / ${compact(t.comments)} / ${compact(t.shares)}`} />
      <Stat label="Views / impressions" value={`${compact(t.views)} / ${compact(t.impressions)}`} /></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card><div className="mb-4 flex items-center justify-between gap-2"><h3 className="font-semibold">Trend over time</h3>
        <select aria-label="Trend metric" className={inputCls + ' !w-auto'} value={metric} onChange={(e) => setMetric(e.target.value)}>{Object.entries(METRICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="h-64"><ResponsiveContainer><LineChart data={data.trend}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" fontSize={12} /><YAxis fontSize={12} /><Tooltip />
          <Line type="monotone" dataKey={metric} name={METRICS[metric]} stroke="#4f46e5" strokeWidth={2} dot /></LineChart></ResponsiveContainer></div></Card>
      <Card><h3 className="mb-4 font-semibold">Platform comparison (avg engagement %)</h3>
        <div className="h-64"><ResponsiveContainer><BarChart data={data.platforms.map((p) => ({ ...p, name: platformLabel(p.platform) }))}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Tooltip />
          <Bar dataKey="avgEngagementRate" name="Avg engagement %" radius={[6, 6, 0, 0]}>{data.platforms.map((p) => <Cell key={p.platform} fill={platformColor(p.platform)} />)}</Bar></BarChart></ResponsiveContainer></div></Card></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2"><PostList title="Top-performing content" posts={data.topPerforming} /><PostList title="Lowest-performing content" posts={data.lowestPerforming} /></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card><h3 className="mb-4 font-semibold">Sentiment distribution</h3>{extra.a?.summary?.analysedCount ? <SentimentChart summary={extra.a.summary} /> : <p className="py-10 text-center text-sm text-slate-500">No analysed content yet. <Link className="text-indigo-600 underline" to="/analysis">Run an analysis</Link></p>}</Card>
      <Card><h3 className="mb-4 font-semibold">Content categories</h3>{extra.a?.summary?.analysedCount ? <CategoryChart summary={extra.a.summary} /> : <p className="py-10 text-center text-sm text-slate-500">Categories appear after analysis.</p>}</Card></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card><h3 className="mb-3 font-semibold">AI-generated insights</h3>{extra.r ? <><ul className="list-disc space-y-1.5 pl-5 text-sm">{extra.r.result.patterns.map((p, i) => <li key={i}>{p}</li>)}</ul>{extra.r.demo && <p className="mt-2 text-xs text-amber-600">Demo mode (rule-based, no AI)</p>}</> : <p className="text-sm text-slate-500">No recommendations yet. <Link className="text-indigo-600 underline" to="/recommendations">Generate strategy</Link></p>}</Card>
      <Card><h3 className="mb-3 font-semibold">Recent analyses</h3>{extra.a?.data?.length ? <ul className="divide-y">{extra.a.data.slice(0, 5).map((r) => (<li key={r._id} className="flex justify-between gap-3 py-2 text-sm"><span className="truncate">{r.content.title}</span><span className="shrink-0 text-xs text-slate-500">{r.result.category} - {fmtDate(r.createdAt)}{r.demo ? ' - demo' : ''}</span></li>))}</ul> : <p className="text-sm text-slate-500">No analyses yet.</p>}</Card></div>
  </>);
}
