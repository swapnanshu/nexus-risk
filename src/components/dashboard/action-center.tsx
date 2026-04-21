"use client";

import { useFleetData } from "@/hooks/use-fleet-data";
import { useInventory } from "@/hooks/use-inventory";
import {
  rerouteShipmentAction,
  updateShipmentStatus,
  proceedWithCautionAction,
} from "@/app/actions/crud";
import {
  AlertTriangle,
  CheckCircle,
  Navigation,
  Anchor,
  Info,
  RotateCcw,
  FastForward,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

export function ActionCenter() {
  const { data: fleetData, isLoading: fleetLoading } = useFleetData();
  const { data: inventoryData, isLoading: invLoading } = useInventory();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

  if (fleetLoading || invLoading || !fleetData) {
    return (
      <div className="h-full rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
    );
  }

  const atRiskShips = fleetData.fleet
    .filter((s: any) => s.status === "AT_RISK")
    .map((ship: any) => {
      const ledgerData = inventoryData?.find((inv) => inv.id === ship.id);
      return { ...ship, ...ledgerData };
    });

  const reroutedShips = fleetData.fleet.filter(
    (s: any) => s.status === "REROUTED",
  );

  const executeAction = async (actionFn: () => Promise<any>) => {
    setIsProcessing(true);
    await actionFn();
    await queryClient.invalidateQueries({ queryKey: ["fleet-and-risks"] });
    await queryClient.invalidateQueries({ queryKey: ["fleet-inventory"] });
    setIsProcessing(false);
  };

  return (
    <div className="flex h-full flex-col rounded-xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
      <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 shrink-0">
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-300">
          Fleet Command Center
        </h2>
      </div>

      <div className="flex-1 p-5 overflow-y-auto space-y-6 pb-12">
        {atRiskShips.length === 0 && reroutedShips.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 min-h-50">
            <CheckCircle className="h-12 w-12 mb-2 opacity-50 text-emerald-500" />
            <p>All vessels operating nominally.</p>
          </div>
        )}

        {atRiskShips.map((ship) => {
          // --- SPATIAL MATH & PROPORTIONAL RISK LOGIC ---
          const cargoType = ship.cargo_type || "UNKNOWN";
          const baseCost = ship.base_freight_cost_usd || 15000;
          const cargoValue = ship.cargo_value_usd || 0;
          const exposureKm = ship.threat_exposure_km || 0;

          // Classify severity based on kilometers traversed inside the polygon
          const isFringeHit = exposureKm < 100;
          const severityTag = isFringeHit ? "MINOR CLIP" : "DIRECT HIT";

          // Loss probability scales directly with distance inside the storm (Max 45% loss)
          const riskMultiplier = Math.min(0.45, exposureKm / 1000);
          const expectedLoss = cargoValue * riskMultiplier;

          const fuelPenalty = baseCost * 0.18;
          const idleCharterCost = 5000 * 5;

          // Smart Recommendation
          let recommendation = "";
          if (isFringeHit) {
            recommendation = `Route barely clips threat zone (${exposureKm.toFixed(1)} km exposure). Estimated risk exposure is minimal ($${expectedLoss.toLocaleString(undefined, { maximumFractionDigits: 0 })}). Proceeding with caution is advised to save $${fuelPenalty.toLocaleString(undefined, { maximumFractionDigits: 0 })} in evasion costs.`;
          } else if (cargoType === "PERISHABLE" || cargoType === "HAZARDOUS") {
            recommendation = `Direct hit (${exposureKm.toFixed(1)} km) for sensitive cargo. HALTING NOT ADVISED. Execute Reroute immediately to protect $${cargoValue.toLocaleString()} inventory.`;
          } else {
            recommendation = `Direct hit (${exposureKm.toFixed(1)} km). Massive risk exposure ($${expectedLoss.toLocaleString(undefined, { maximumFractionDigits: 0 })}). Halting vessel (Option B) is most cost-effective.`;
          }

          return (
            <div
              key={ship.id}
              className={`rounded-lg border bg-slate-950 shadow-[0_0_15px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col ${isFringeHit ? "border-amber-500/50" : "border-rose-500/50"}`}
            >
              {/* Header */}
              <div
                className={`p-4 border-b ${isFringeHit ? "border-amber-500/20 bg-amber-500/5" : "border-rose-500/20 bg-rose-500/5"}`}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex items-center ${isFringeHit ? "text-amber-500" : "text-rose-500"}`}
                  >
                    <AlertTriangle className="h-5 w-5 mr-2 animate-pulse" />
                    <h3 className="font-bold uppercase tracking-wide">
                      {ship.vessel_name}
                    </h3>
                  </div>
                  <span
                    className={`text-[10px] font-black tracking-widest text-white px-2 py-1 rounded ${isFringeHit ? "bg-amber-500" : "bg-rose-500"}`}
                  >
                    {severityTag} ({exposureKm.toFixed(0)} KM)
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  Intersects Threat Zone. Exposure value:{" "}
                  <strong
                    className={isFringeHit ? "text-amber-400" : "text-rose-400"}
                  >
                    $
                    {expectedLoss.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </strong>
                  .
                </p>
              </div>

              {/* Triage Area */}
              <div className="p-4 space-y-4">
                <div className="flex bg-blue-500/10 border border-blue-500/30 p-3 rounded items-start">
                  <Info className="h-5 w-5 text-blue-400 mr-2 mt-0.5 shrink-0" />
                  <p className="text-xs text-blue-200 leading-relaxed font-medium">
                    <strong className="text-blue-400 uppercase tracking-widest text-[10px]">
                      Copilot Analysis:
                    </strong>
                    <br />
                    {recommendation}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Option A: Evade */}
                  <div className="border border-slate-700 bg-slate-900 rounded p-3 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase">
                        A: Evade
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Cost:{" "}
                        <strong className="text-rose-400">
                          +$
                          {fuelPenalty.toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })}
                        </strong>
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        executeAction(() => rerouteShipmentAction(ship.id))
                      }
                      disabled={isProcessing}
                      className="mt-3 w-full rounded bg-emerald-600/20 border border-emerald-500/50 py-1.5 text-[10px] font-bold text-emerald-500 hover:bg-emerald-600 hover:text-white transition-colors uppercase"
                    >
                      Evade
                    </button>
                  </div>

                  {/* Option B: Halt */}
                  <div className="border border-slate-700 bg-slate-900 rounded p-3 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                        B: Halt
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Cost:{" "}
                        <strong className="text-rose-400">
                          +${idleCharterCost.toLocaleString()}
                        </strong>
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        executeAction(() =>
                          updateShipmentStatus(ship.id, "HALTED"),
                        )
                      }
                      disabled={isProcessing}
                      className="mt-3 w-full rounded bg-amber-500/10 border border-amber-500/50 py-1.5 text-[10px] font-bold text-amber-500 hover:bg-amber-500 hover:text-slate-900 transition-colors uppercase"
                    >
                      Halt
                    </button>
                  </div>

                  {/* 🚀 Option C: Proceed (Ignore Risk) */}
                  <div
                    className={`border ${isFringeHit ? "border-blue-500/30 bg-blue-500/10" : "border-slate-700 bg-slate-900"} rounded p-3 flex flex-col justify-between`}
                  >
                    <div>
                      <span
                        className={`text-[10px] font-bold tracking-widest uppercase ${isFringeHit ? "text-blue-400" : "text-slate-400"}`}
                      >
                        C: Proceed
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Accept{" "}
                        <strong className="text-rose-400">
                          $
                          {expectedLoss.toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })}
                        </strong>{" "}
                        risk.
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        executeAction(() => proceedWithCautionAction(ship.id))
                      }
                      disabled={isProcessing}
                      className={`mt-3 w-full rounded border py-1.5 text-[10px] font-bold transition-colors uppercase ${isFringeHit ? "bg-blue-600 border-blue-500 text-white hover:bg-blue-500" : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"}`}
                    >
                      Proceed
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
