import { useCallback, useEffect, useRef, useState } from 'react'; import { Download, FileUp, Library as LibIcon, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../services/api'; import useDebounce from '../hooks/useDebounce';
import { Button, Card, Empty, ErrorBanner, Field, PageHeader, Spinner, inputCls } from '../components/ui'; import { PLATFORMS, fmtDate, pct, platformLabel } from '../utils/format';
const blank = { title: '', description: '', platform: 'instagram', publishedAt: '', likes: 0, comments: 0, shares: 0, views: 0, impressions: 0 };
function ContentForm({ item, onClose, onSaved }) {
  const [f, setF] = useState(item ? { ...blank, ...item, ...item.metrics, publishedAt: item.publishedAt.slice(0, 10) } : blank); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr('');
    const body = { title: f.title, description: f.description, platform: f.platform, publishedAt: f.publishedAt, metrics: Object.fromEntries(['likes', 'comments', 'shares', 'views', 'impressions'].map((k) => [k, Number(f[k]) || 0])) };
    try { item ? await api.updateContent(item._id, body) : await api.createContent(body); onSaved(); } catch (x) { setErr(x.message); setBusy(false); } };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto">
      <div className="mb-4 flex justify-between"><h2 className="text-lg font-semibold">{item ? 'Edit content' : 'Add content'}</h2><button aria-label="Close" onClick={onClose}><X className="h-5 w-5" /></button></div>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title"><input required className={inputCls} value={f.title} onChange={set('title')} /></Field>
        <Field label="Description"><textarea rows={3} className={inputCls} value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Platform"><select className={inputCls} value={f.platform} onChange={set('platform')}>{PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></Field>
          <Field label="Published"><input required type="date" className={inputCls} value={f.publishedAt} onChange={set('publishedAt')} /></Field></div>
        <div className="grid grid-cols-3 gap-3">{['likes', 'comments', 'shares', 'views', 'impressions'].map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><input type="number" min="0" className={inputCls} value={f[k]} onChange={set(k)} /></Field>)}</div>
        <ErrorBanner message={err} /><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></div>
      </form></Card></div>);
}
export default function Library() {
  const [q, setQ] = useState({ search: '', platform: '', sort: 'publishedAt', from: '', to: '', minEngagement: '' }); const [page, setPage] = useState(1);
  const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [loading, setLoading] = useState(true); const [form, setForm] = useState(null); const [imp, setImp] = useState(null);
  const fileRef = useRef(); const dq = { ...q, search: useDebounce(q.search) };
  const load = useCallback(() => { setLoading(true); setErr(''); api.listContent({ ...dq, page, limit: 10 }).then(setRes).catch((e) => setErr(e.message)).finally(() => setLoading(false)); }, [JSON.stringify(dq), page]); // eslint-disable-line
  useEffect(load, [load]);
  const upd = (k) => (e) => { setQ({ ...q, [k]: e.target.value }); setPage(1); };
  const upload = async (e) => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; setImp({ busy: true });
    try { const r = await api.importCsv(file); setImp({ ok: true, ...r.data }); load(); } catch (x) { setImp({ error: x.message, errors: x.details }); } };
  const del = async (c) => { if (!window.confirm(`Delete "${c.title}"?`)) return; try { await api.deleteContent(c._id); load(); } catch (x) { setErr(x.message); } };
  const items = res?.data || [], pg = res?.pagination; const filtered = Object.entries(q).some(([k, v]) => v && k !== 'sort');
  return (<>
    <PageHeader title="Content Library" subtitle="Everything you've uploaded or added manually">
      <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={upload} />
      <Button variant="secondary" onClick={() => fileRef.current.click()}><FileUp className="h-4 w-4" />Import CSV</Button>
      <Button onClick={() => setForm({})}><Plus className="h-4 w-4" />Add content</Button></PageHeader>
    <Card className="mb-4 !p-4"><div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600"><Download className="h-4 w-4" />Sample datasets:
      {PLATFORMS.map((p) => <a key={p.value} className="text-indigo-600 hover:underline" href={`/samples/${p.value}.csv`} download>{p.label}</a>)}
      <span className="text-xs text-slate-400">Required columns: title, platform, publishedAt</span></div></Card>
    {imp && (<div className={`mb-4 rounded-lg border px-4 py-3 text-sm ${imp.error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
      {imp.busy ? 'Importing...' : imp.error ? imp.error : `Imported ${imp.inserted}, skipped ${imp.duplicates} duplicates, rejected ${imp.rejected} rows.`}
      {imp.errors?.length > 0 && !imp.error && <ul className="mt-1 list-disc pl-5 text-xs">{imp.errors.slice(0, 5).map((e, i) => <li key={i}>Row {e.row}: {e.message}</li>)}</ul>}
      <button className="ml-3 underline" onClick={() => setImp(null)}>Dismiss</button></div>)}
    <Card className="mb-4 !p-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <input aria-label="Search" placeholder="Search title or description" className={inputCls + ' lg:col-span-2'} value={q.search} onChange={upd('search')} />
      <select aria-label="Platform" className={inputCls} value={q.platform} onChange={upd('platform')}><option value="">All platforms</option>{PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
      <input aria-label="From date" type="date" className={inputCls} value={q.from} onChange={upd('from')} /><input aria-label="To date" type="date" className={inputCls} value={q.to} onChange={upd('to')} />
      <select aria-label="Sort" className={inputCls} value={q.sort} onChange={upd('sort')}><option value="publishedAt">Newest first</option><option value="engagementRate">Top engagement</option></select>
      <input aria-label="Min engagement" type="number" min="0" step="0.1" placeholder="Min engagement %" className={inputCls} value={q.minEngagement} onChange={upd('minEngagement')} />
      {filtered && <Button variant="secondary" onClick={() => { setQ({ search: '', platform: '', sort: q.sort, from: '', to: '', minEngagement: '' }); setPage(1); }}>Clear filters</Button>}</div></Card>
    <ErrorBanner message={err} onRetry={load} />
    {loading && !res ? <Spinner /> : !items.length ? (
      <Empty icon={LibIcon} title={filtered ? 'No matching content' : 'Your library is empty'} text={filtered ? 'Try adjusting or clearing the filters.' : 'Import one of the sample CSVs above or add your first piece of content.'}>
        {!filtered && <Button onClick={() => setForm({})}>Add content</Button>}</Empty>) : (
      <Card className="overflow-x-auto !p-0"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr>
        {['Title', 'Platform', 'Published', 'Likes', 'Comments', 'Shares', 'Reach', 'Engagement', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className={`divide-y ${loading ? 'opacity-50' : ''}`}>{items.map((c) => (<tr key={c._id} className="hover:bg-slate-50">
          <td className="max-w-xs truncate px-4 py-3 font-medium">{c.title}</td><td className="px-4 py-3">{platformLabel(c.platform)}</td><td className="whitespace-nowrap px-4 py-3">{fmtDate(c.publishedAt)}</td>
          <td className="px-4 py-3">{c.metrics.likes}</td><td className="px-4 py-3">{c.metrics.comments}</td><td className="px-4 py-3">{c.metrics.shares}</td><td className="px-4 py-3">{c.metrics.impressions || c.metrics.views}</td>
          <td className="px-4 py-3 font-semibold text-indigo-700">{pct(c.engagementRate)}</td>
          <td className="whitespace-nowrap px-4 py-3 text-right"><button aria-label="Edit" className="p-1 text-slate-500 hover:text-indigo-600" onClick={() => setForm(c)}><Pencil className="h-4 w-4" /></button>
            <button aria-label="Delete" className="p-1 text-slate-500 hover:text-rose-600" onClick={() => del(c)}><Trash2 className="h-4 w-4" /></button></td></tr>))}</tbody></table>
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-slate-500"><span>{pg.total} items - page {pg.page} of {pg.pages}</span>
          <div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= pg.pages} onClick={() => setPage(page + 1)}>Next</Button></div></div></Card>)}
    {form && <ContentForm item={form._id ? form : null} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
  </>);
}
