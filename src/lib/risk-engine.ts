// lib/risk-engine.ts
import { RiskLevel } from "@/types";

export function calculateNexusScore(
  geoScore: number, // 0-100
  climateScore: number, // 0-100
  urbanScore: number, // 0-100
) {
  // Weights defined in our architecture
  const weights = { geo: 0.5, climate: 0.3, urban: 0.2 };

  const totalRiskScore =
    geoScore * weights.geo +
    climateScore * weights.climate +
    urbanScore * weights.urban;

  // Determine categorical risk level
  let riskLevel: RiskLevel = "LOW";
  if (totalRiskScore >= 80) riskLevel = "EXTREME";
  else if (totalRiskScore >= 60) riskLevel = "HIGH";
  else if (totalRiskScore >= 40) riskLevel = "MEDIUM";

  // Generate an automated synthesis summary
  const summaryReasoning = generateSummary(
    riskLevel,
    geoScore,
    climateScore,
    urbanScore,
  );

  return {
    totalRiskScore: Number(totalRiskScore.toFixed(2)),
    riskLevel,
    geopoliticalComponent: Number(geoScore.toFixed(2)),
    climateComponent: Number(climateScore.toFixed(2)),
    urbanComponent: Number(urbanScore.toFixed(2)),
    summaryReasoning,
  };
}

function generateSummary(
  level: string,
  geo: number,
  clim: number,
  urb: number,
): string {
  if (level === "LOW")
    return "Normal operational conditions. No significant convergence of risks detected.";

  const highestRisk = Math.max(geo, clim, urb);
  let primaryDriver = "";

  if (highestRisk === geo) primaryDriver = "Geopolitical instability";
  else if (highestRisk === clim) primaryDriver = "Severe weather conditions";
  else primaryDriver = "Hazardous urban/environmental factors";

  return `${level} Risk Status: Operations are currently threatened, primarily driven by ${primaryDriver}.`;
}
