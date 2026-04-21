"use client";

import { useRiskData } from "@/hooks/use-risk-data";
import { Globe, Wind, Factory } from "lucide-react";

export function ScoreCard() {
  const { data: locations, isLoading } = useRiskData();

  if (isLoading || !locations)
    return (
      <div className="h-full rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
    );

  // Find the location with the highest risk to feature in the panel
  const topRisk = [...locations].sort(
    (a, b) =>
      (b.current_score?.total_risk_score || 0) -
      (a.current_score?.total_risk_score || 0),
  )[0];

  if (!topRisk || !topRisk.current_score) return null;
  const score = topRisk.current_score;

  return (
    <div className="flex h-full flex-col justify-between rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-xl">
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Highest Risk Hub
        </h2>
        <h3 className="mt-1 text-2xl font-black text-slate-100">
          {topRisk.name}
        </h3>
        <div className="mt-4 inline-flex items-center rounded bg-slate-950 px-3 py-1 font-mono text-xl font-bold text-rose-500 border border-slate-800">
          SCORE: {score.total_risk_score}
        </div>
      </div>

      <div className="mt-8 space-y-4">
        <MetricRow
          icon={<Globe />}
          label="Geopolitical Volatility"
          value={score.geopolitical_component}
        />
        <MetricRow
          icon={<Wind />}
          label="Climate Hazards"
          value={score.climate_component}
        />
        <MetricRow
          icon={<Factory />}
          label="Urban Friction (AQI)"
          value={score.urban_component}
        />
      </div>
    </div>
  );
}

function MetricRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
      <div className="flex items-center text-slate-400">
        <div className="mr-3 h-4 w-4">{icon}</div>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <span className="font-mono text-sm text-slate-200">{value}/100</span>
    </div>
  );
}
