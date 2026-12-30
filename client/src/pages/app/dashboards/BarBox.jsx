import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../../../components/ui.jsx';

// One small bar chart with a tooltip. The table below it is for screen readers.
export default function BarBox({ title, data, color, format = (value) => value, unit }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <Card>
      <h2 className="text-xl">{title}</h2>
      <p className="mb-3 text-sm text-soft">{format(total)} in the last six months</p>
      <div className="h-56" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--hair)" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--soft)', fontSize: 13 }} />
            <YAxis width={48} tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: 'var(--soft)', fontSize: 13 }} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
            <Tooltip cursor={{ fill: 'var(--hair)' }} formatter={(value) => [format(value), unit]} contentStyle={{ background: 'var(--panel-strong)', border: '1px solid var(--edge)', borderRadius: 14, color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
            <Bar dataKey="value" fill={color} radius={[7, 7, 0, 0]} maxBarSize={38} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only"><caption>{title}</caption><tbody>{data.map((item) => <tr key={item.month}><th>{item.month}</th><td>{format(item.value)}</td></tr>)}</tbody></table>
    </Card>
  );
}
