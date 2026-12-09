import { Loader2, AlertCircle } from 'lucide-react';
export const cn = (...a) => a.filter(Boolean).join(' ');
export const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';
export function Button({ variant = 'primary', className, ...p }) {
  const v = { primary: 'bg-indigo-600 text-white hover:bg-indigo-700', secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50', danger: 'text-rose-600 hover:bg-rose-50' }[variant];
  return <button className={cn('inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50', v, className)} {...p} />;
}
export const Card = ({ className, ...p }) => <div className={cn('rounded-xl border border-slate-200 bg-white p-5 shadow-sm', className)} {...p} />;
export const Spinner = () => <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-indigo-600" /></div>;
export const ErrorBanner = ({ message, onRetry }) => message ? (
  <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
    <AlertCircle className="h-4 w-4 shrink-0" /><span className="flex-1">{message}</span>{onRetry && <button onClick={onRetry} className="font-medium underline">Retry</button>}</div>) : null;
export const Empty = ({ icon: Icon, title, text, children }) => (
  <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
    {Icon && <Icon className="mb-3 h-10 w-10 text-slate-300" />}<h3 className="font-semibold text-slate-800">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p><div className="mt-4 flex gap-2">{children}</div></div>);
export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
    {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></div>);
export const Field = ({ label, children }) => <label className="block text-sm font-medium text-slate-700">{label}<div className="mt-1 font-normal">{children}</div></label>;
