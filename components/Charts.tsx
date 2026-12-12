"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, EmptyState } from "./ui";

export const PALETTE = ["#4F46E5", "#7C3AED", "#60A5FA", "#F59E0B", "#10B981"];

const tooltipStyle = {
  background: "rgb(var(--card))",
  border: "1px solid rgb(var(--line))",
  borderRadius: 12,
  color: "rgb(var(--fg))",
  fontSize: 12,
};
const axis = { fontSize: 12, fill: "rgb(var(--muted))" };

export function ChartCard({ title, subtitle, children, className }: { title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <h3 className="text-base font-semibold">{title}</h3>
      {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      <div className="mt-4 h-64">{children}</div>
    </Card>
  );
}

type Row = Record<string, string | number>;

export function TrendLine({ data, xKey, yKey, unit = "", domain }: { data: Row[]; xKey: string; yKey: string; unit?: string; domain?: [number, number] }) {
  if (!data.length) return <EmptyState title="No data yet" text="Charts appear once there is activity." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PALETTE[0]} stopOpacity={0.35} />
            <stop offset="100%" stopColor={PALETTE[1]} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="areaStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={PALETTE[0]} />
            <stop offset="100%" stopColor={PALETTE[1]} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={false} />
        <YAxis tick={axis} tickLine={false} axisLine={false} domain={domain} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}${unit}`, ""]} />
        <Area
          type="monotone"
          dataKey={yKey}
          stroke="url(#areaStroke)"
          strokeWidth={3}
          fill="url(#areaFill)"
          dot={{ r: 3.5, strokeWidth: 2, stroke: "#fff", fill: PALETTE[1] }}
          activeDot={{ r: 6 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Bars({ data, xKey, yKey, unit = "", domain }: { data: Row[]; xKey: string; yKey: string; unit?: string; domain?: [number, number] }) {
  if (!data.length) return <EmptyState title="No data yet" text="Charts appear once work has been graded." />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PALETTE[1]} />
            <stop offset="100%" stopColor={PALETTE[0]} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
        <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={false} interval={0} />
        <YAxis tick={axis} tickLine={false} axisLine={false} domain={domain} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgb(var(--primary) / 0.08)" }} formatter={(v) => [`${v}${unit}`, ""]} />
        <Bar dataKey={yKey} radius={[10, 10, 0, 0]} fill="url(#barFill)" maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data }: { data: { name: string; value: number }[] }) {
  const filtered = data.filter((d) => d.value > 0);
  if (!filtered.length) return <EmptyState title="No users yet" />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={filtered} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
          {filtered.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
