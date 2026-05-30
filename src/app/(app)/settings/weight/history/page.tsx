"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";

type WeightEntry = {
  id: string;
  weight: number;
  unit: string;
  date: string;
};

export default function WeightHistoryPage() {
  const [logs, setLogs] = useState<WeightEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/weight-logs")
      .then((res) => res.json())
      .then((data) => {
        setLogs(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this weight entry?")) return;
    setDeletingId(id);

    const res = await fetch(`/api/weight-logs?id=${id}`, { method: "DELETE" });

    if (res.ok) {
      setLogs((prev) => prev.filter((l) => l.id !== id));
    }

    setDeletingId(null);
  }

  // Chart dimensions
  const pad = { top: 20, right: 20, bottom: 40, left: 50 };
  const w = 340;
  const h = 220;
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  // Compute scale
  const values = logs.map((l) => l.weight);
  const minVal = values.length ? Math.floor(Math.min(...values) - 1) : 50;
  const maxVal = values.length ? Math.ceil(Math.max(...values) + 1) : 80;
  const range = maxVal - minVal || 1;

  const xScale = (i: number) =>
    pad.left + (logs.length > 1 ? (i / (logs.length - 1)) * chartW : chartW / 2);
  const yScale = (v: number) =>
    pad.top + chartH - ((v - minVal) / range) * chartH;

  // Y-axis ticks
  const yTicks = 4;
  const yStep = range / yTicks;

  // Format date for axis
  function formatDate(iso: string) {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  // Format for display
  function formatDisplayDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) + " " + d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  const linePath =
    logs.length > 1
      ? logs
          .map((l, i) => `${i === 0 ? "M" : "L"}${xScale(i)},${yScale(l.weight)}`)
          .join(" ")
      : "";

  if (loading) return null;

  return (
    <main className="space-y-5">
      <Link
        href="/settings"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ink shadow-soft"
        aria-label="Back to settings"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <PageHeader
        eyebrow="History"
        title="Weight"
        action={
          <Link
            href="/settings/weight"
            aria-label="Edit weight"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-herb text-white shadow-soft"
          >
            <Pencil aria-hidden="true" size={20} />
          </Link>
        }
      />

      <section className="rounded-lg bg-white/80 p-4 shadow-soft">
        {logs.length < 2 ? (
          <div className="flex items-center justify-center py-12 text-sm text-ink/60">
            {logs.length === 0
              ? "No weight records yet. Save your weight to start tracking."
              : "Log your weight at least twice to see the chart."}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full"
            style={{ maxWidth: w }}
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Grid lines + Y labels */}
            {Array.from({ length: yTicks + 1 }, (_, i) => {
              const val = minVal + i * yStep;
              const y = yScale(val);
              return (
                <g key={i}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={w - pad.right}
                    y2={y}
                    stroke="#E7ECE9"
                    strokeWidth="1"
                  />
                  <text
                    x={pad.left - 8}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="middle"
                    fill="#1F2933"
                    fontSize="11"
                    fontWeight="600"
                    opacity="0.5"
                  >
                    {Math.round(val)}
                  </text>
                </g>
              );
            })}

            {/* Line */}
            <path
              d={linePath}
              fill="none"
              stroke="#246B52"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Dots */}
            {logs.map((l, i) => (
              <circle
                key={i}
                cx={xScale(i)}
                cy={yScale(l.weight)}
                r={i === logs.length - 1 ? 5 : 3}
                fill={i === logs.length - 1 ? "#246B52" : "#246B52"}
                stroke="white"
                strokeWidth="2"
              />
            ))}

            {/* X labels (first + last + every few) */}
            {logs.map(
              (l, i) =>
                (i === 0 ||
                  i === logs.length - 1 ||
                  i % Math.max(1, Math.floor(logs.length / 5)) === 0) && (
                  <text
                    key={i}
                    x={xScale(i)}
                    y={h - pad.bottom + 18}
                    textAnchor="middle"
                    fill="#1F2933"
                    fontSize="10"
                    fontWeight="600"
                    opacity="0.5"
                  >
                    {formatDate(l.date)}
                  </text>
                ),
            )}
          </svg>
        )}
      </section>

      {/* Latest weight summary */}
      {logs.length > 0 && (
        <section className="rounded-lg bg-white/80 p-4 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-ink/50">
                Current weight
              </p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {logs[logs.length - 1].weight}
                <span className="ml-1 text-base font-semibold text-ink/40">
                  {logs[logs.length - 1].unit}
                </span>
              </p>
            </div>
            {logs.length > 1 && (
              <div className="text-right">
                <p className="text-xs font-semibold uppercase text-ink/50">
                  Change
                </p>
                <p
                  className={`mt-1 text-lg font-bold ${
                    logs[logs.length - 1].weight >= logs[0].weight
                      ? "text-tomato"
                      : "text-herb"
                  }`}
                >
                  {(logs[logs.length - 1].weight - logs[0].weight) >= 0
                    ? "+"
                    : ""}
                  {(logs[logs.length - 1].weight - logs[0].weight).toFixed(1)}
                  <span className="ml-1 text-sm font-semibold opacity-60">
                    {logs[logs.length - 1].unit}
                  </span>
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* All entries */}
      {logs.length > 0 && (
        <section className="rounded-lg bg-white/80 p-4 shadow-soft">
          <h3 className="mb-3 text-sm font-bold text-ink">All entries</h3>
          <div className="space-y-2">
            {[...logs].reverse().map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-lg bg-mist/70 px-3 py-2"
              >
                <span className="text-sm text-ink/60">
                  {formatDisplayDate(l.date)}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-ink">
                    {l.weight}{" "}
                    <span className="font-normal text-ink/40">{l.unit}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(l.id)}
                    disabled={deletingId === l.id}
                    className="rounded-full p-1.5 text-ink/30 hover:bg-tomato/10 hover:text-tomato disabled:opacity-30"
                    aria-label="Delete entry"
                  >
                    <Trash2 aria-hidden="true" size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
