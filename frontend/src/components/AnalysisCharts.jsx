import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
const SENT = { positive: '#10b981', neutral: '#94a3b8', negative: '#ef4444' };
export const SentimentChart = ({ summary }) => (
  <div className="h-60"><ResponsiveContainer><PieChart><Pie data={Object.entries(summary.sentiment).filter(([, v]) => v).map(([name, value]) => ({ name, value }))} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
    {Object.keys(summary.sentiment).filter((k) => summary.sentiment[k]).map((k) => <Cell key={k} fill={SENT[k]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div>);
export const CategoryChart = ({ summary, data = summary.categories, color = '#6366f1' }) => (
  <div className="h-60"><ResponsiveContainer><BarChart data={data.slice(0, 8)} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
    <XAxis type="number" allowDecimals={false} fontSize={12} /><YAxis type="category" dataKey="name" width={110} fontSize={12} /><Tooltip /><Bar dataKey="count" name="Posts" fill={color} radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>);
export const Chip = ({ children }) => <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{children}</span>;
