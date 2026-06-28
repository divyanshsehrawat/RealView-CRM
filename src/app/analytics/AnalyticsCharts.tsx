"use client";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

type StageDatum = {
  stage: string;
  label: string;
  color: string;
  value: number;
  count: number;
};

type RevenueDatum = {
  month: string;
  revenue: number;
};

function formatCurrency(n: number) {
  return `$${n.toLocaleString()}`;
}

export default function AnalyticsCharts({
  wonValue,
  openValue,
  totalDeals,
  stageData,
  revenueByMonth,
}: {
  wonValue: number;
  openValue: number;
  totalDeals: number;
  stageData: StageDatum[];
  revenueByMonth: RevenueDatum[];
}) {
  return (
    <div>
      {/* Hero stat row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#262626] bg-[#161616] p-5">
          <p className="flex items-center gap-2 text-sm text-[#8b8b8b]">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: "#34d399" }}
            />
            Won revenue
          </p>
          <p className="mt-1 text-3xl font-semibold text-white">
            {formatCurrency(wonValue)}
          </p>
        </div>
        <div className="rounded-lg border border-[#262626] bg-[#161616] p-5">
          <p className="flex items-center gap-2 text-sm text-[#8b8b8b]">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: "#60a5fa" }}
            />
            Open pipeline
          </p>
          <p className="mt-1 text-3xl font-semibold text-white">
            {formatCurrency(openValue)}
          </p>
        </div>
        <div className="rounded-lg border border-[#262626] bg-[#161616] p-5">
          <p className="text-sm text-[#8b8b8b]">Total deals</p>
          <p className="mt-1 text-3xl font-semibold text-white">
            {totalDeals}
          </p>
        </div>
      </div>

      {/* Revenue over time - line chart */}
      <div className="mt-6 rounded-lg border border-[#262626] bg-[#161616] p-5">
        <p className="mb-4 text-sm font-medium text-[#ededed]">
          Won revenue by month
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={revenueByMonth}>
              <CartesianGrid stroke="#262626" vertical={false} />
              <XAxis
                dataKey="month"
                stroke="#8b8b8b"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: "#262626" }}
              />
              <YAxis
                stroke="#8b8b8b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `$${v >= 1000 ? `${v / 1000}k` : v}`}
              />
              <Tooltip
                cursor={{ stroke: "#262626" }}
                contentStyle={{
                  background: "#161616",
                  border: "1px solid #262626",
                  borderRadius: 8,
                  color: "#ededed",
                  fontSize: 13,
                }}
                labelStyle={{ color: "#ededed", fontWeight: 600 }}
                itemStyle={{ color: "#ededed" }}
                formatter={(value) => [formatCurrency(Number(value)), "Revenue"]}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#6366f1"
                strokeWidth={2}
                dot={{ r: 3, fill: "#6366f1" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Deal value by stage - bar chart */}
      <div className="mt-6 rounded-lg border border-[#262626] bg-[#161616] p-5">
        <p className="mb-4 text-sm font-medium text-[#ededed]">
          Deal value by stage
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageData}>
              <CartesianGrid stroke="#262626" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#8b8b8b"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: "#262626" }}
              />
              <YAxis
                stroke="#8b8b8b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `$${v >= 1000 ? `${v / 1000}k` : v}`}
              />
              <Tooltip
                cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                contentStyle={{
                  background: "#161616",
                  border: "1px solid #262626",
                  borderRadius: 8,
                  color: "#ededed",
                  fontSize: 13,
                }}
                labelStyle={{ color: "#ededed", fontWeight: 600 }}
                itemStyle={{ color: "#ededed" }}
                formatter={(value) => [formatCurrency(Number(value)), "Value"]}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {stageData.map((entry) => (
                  <Cell key={entry.stage} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex flex-wrap gap-4">
          {stageData.map((s) => (
            <div key={s.stage} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-xs text-[#8b8b8b]">
                {s.label} · {s.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}