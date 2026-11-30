"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Compass, Globe, MonitorSmartphone } from "lucide-react";
import { Reveal } from "@/components/reveal";
import type {
  BrowserClicksItem,
  CountryClicksItem,
  DailyClicksPoint,
  DeviceClicksItem,
} from "@/lib/queries";

interface AnalyticsChartsProps {
  clicksByDay: DailyClicksPoint[];
  topCountries: CountryClicksItem[];
  devices: DeviceClicksItem[];
  browsers: BrowserClicksItem[];
  totalClicks: number;
}

interface TooltipPayloadEntry {
  name?: string | number;
  value?: string | number;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<TooltipPayloadEntry>;
  labelFormatter?: (label: string) => string;
}

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatShortUtcDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return shortDateFormatter.format(parsed);
}

function capitalize(value: string): string {
  if (!value) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function CustomChartTooltip({
  active,
  label,
  payload,
  labelFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const first = payload[0];
  const rawLabel =
    label !== undefined && label !== "" ? String(label) : String(first.name ?? "");
  const displayLabel = labelFormatter ? labelFormatter(rawLabel) : rawLabel;
  const count = Number(first.value ?? 0);

  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      <p className="font-medium text-popover-foreground">{displayLabel}</p>
      <p className="mt-0.5 font-mono text-muted-foreground tabular-nums">
        <span className="font-semibold text-signal">
          {count.toLocaleString("en-US")}
        </span>{" "}
        {count === 1 ? "click" : "clicks"}
      </p>
    </div>
  );
}

function ChartEmptyState({
  icon,
  message,
}: {
  icon: React.ReactNode;
  message: string;
}) {
  return (
    <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 text-center">
      <div className="mb-2 text-muted-foreground">{icon}</div>
      <p className="max-w-xs text-xs text-muted-foreground">{message}</p>
    </div>
  );
}

export function AnalyticsCharts({
  clicksByDay,
  topCountries,
  devices,
  browsers,
  totalClicks,
}: AnalyticsChartsProps) {
  const normalizedDevices = React.useMemo(
    () =>
      devices.map((item) => ({
        name: capitalize(item.device),
        clicks: item.clicks,
      })),
    [devices]
  );

  const hasTimelineClicks = React.useMemo(
    () => clicksByDay.some((point) => point.clicks > 0),
    [clicksByDay]
  );

  return (
    <div className="space-y-6">
      {/* Clicks Over Time — Area Chart */}
      <Reveal className="overflow-hidden rounded-2xl border border-border/85 bg-card p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
              Clicks Over Time
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Daily redirect activity over the last 30 days (UTC).
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            30d window
          </span>
        </div>

        {!hasTimelineClicks ? (
          <ChartEmptyState
            icon={<BarChart3 className="size-5" aria-hidden="true" />}
            message="No clicks recorded in the last 30 days. Visit your short link to see live traffic appear here."
          />
        ) : (
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={clicksByDay}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="klipClicksFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortUtcDate}
                  minTickGap={28}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  content={
                    <CustomChartTooltip labelFormatter={formatShortUtcDate} />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  stroke="var(--chart-1)"
                  strokeWidth={2.25}
                  fill="url(#klipClicksFill)"
                  activeDot={{ r: 4.5, strokeWidth: 0, fill: "var(--chart-1)" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Reveal>

      {/* Countries + Devices */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Countries — Horizontal Bar Chart */}
        <Reveal
          delayMs={60}
          className="overflow-hidden rounded-2xl border border-border/85 bg-card p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
              Top Countries
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Visitor distribution by Vercel ISO country header.
            </p>
          </div>

          {topCountries.length === 0 ? (
            <ChartEmptyState
              icon={<Globe className="size-5" aria-hidden="true" />}
              message="Country insights will populate as soon as this link receives clicks."
            />
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topCountries}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="country"
                    width={60}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--foreground)", fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
                    content={<CustomChartTooltip />}
                  />
                  <Bar
                    dataKey="clicks"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={28}
                    fill="var(--chart-2)"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Reveal>

        {/* Device Types — Donut Chart */}
        <Reveal
          delayMs={120}
          className="overflow-hidden rounded-2xl border border-border/85 bg-card p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
              Device Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Mobile, desktop, and tablet share of total redirects.
            </p>
          </div>

          {normalizedDevices.length === 0 ? (
            <ChartEmptyState
              icon={<MonitorSmartphone className="size-5" aria-hidden="true" />}
              message="Device telemetry will appear here after the first redirect."
            />
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-[220px] w-full sm:w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={normalizedDevices}
                      dataKey="clicks"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={3}
                      stroke="var(--card)"
                      strokeWidth={2}
                    >
                      {normalizedDevices.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="flex flex-1 flex-col gap-2.5 text-sm">
                {normalizedDevices.map((entry, index) => {
                  const share =
                    totalClicks > 0
                      ? Math.round((entry.clicks / totalClicks) * 100)
                      : 0;
                  return (
                    <li
                      key={entry.name}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border/75 bg-muted/25 px-3.5 py-2.5"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-foreground">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              CHART_COLORS[index % CHART_COLORS.length],
                          }}
                          aria-hidden="true"
                        />
                        {entry.name}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {entry.clicks.toLocaleString("en-US")} ({share}%)
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Reveal>
      </div>

      {/* Browser Breakdown */}
      <Reveal
        delayMs={150}
        className="overflow-hidden rounded-2xl border border-border/85 bg-card p-5 sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
              Top Browsers
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Parsed from incoming request User-Agent headers.
            </p>
          </div>
          <Compass className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>

        {browsers.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No browser data recorded yet.
          </p>
        ) : (
          <ul className="space-y-3.5">
            {browsers.map((item, index) => {
              const percentage =
                totalClicks > 0
                  ? Math.round((item.clicks / totalClicks) * 100)
                  : 0;
              return (
                <li key={item.browser} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {item.browser}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {item.clicks.toLocaleString("en-US")} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(percentage, 2)}%`,
                        backgroundColor:
                          CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Reveal>
    </div>
  );
}
