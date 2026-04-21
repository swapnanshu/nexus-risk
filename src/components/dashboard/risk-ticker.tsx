// components/dashboard/risk-ticker.tsx
"use client";

import { motion } from "framer-motion";
import { useFleetData } from "@/hooks/use-fleet-data";
import { AlertTriangle, ShieldAlert, CloudLightning } from "lucide-react";

export function RiskTicker() {
  const { data, isLoading } = useFleetData();

  if (isLoading || !data)
    return (
      <div className="h-10 w-full bg-slate-950 border-b border-slate-800" />
    );

  const activeThreats = data.fleet.filter(
    (s) => s.status === "AT_RISK" || s.status === "REROUTED",
  );
  const activeZones = data.risks;

  // If everything is nominal
  if (activeThreats.length === 0 && activeZones.length === 0)
    return (
      <div className="flex h-10 w-full items-center bg-slate-950 px-4 border-b border-slate-800 text-sm text-emerald-500 font-mono">
        <ShieldAlert className="mr-2 h-4 w-4" /> FLEET STATUS NOMINAL: ZERO
        ANOMALIES DETECTED
      </div>
    );

  return (
    <div className="flex h-10 w-full items-center overflow-hidden bg-slate-950 border-b border-rose-900/50">
      <div className="z-10 flex h-full items-center bg-rose-600 px-4 font-bold text-white shadow-[10px_0_15px_rgba(0,0,0,0.5)] tracking-widest text-xs">
        LIVE OPS
      </div>
      <div className="relative flex flex-1 overflow-hidden">
        <motion.div
          className="flex whitespace-nowrap"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ ease: "linear", duration: 30, repeat: Infinity }}
        >
          {/* Duplicate arrays to create the seamless infinite scrolling loop */}
          {[
            ...activeThreats,
            ...activeZones,
            ...activeThreats,
            ...activeZones,
          ].map((item, i) => {
            // Render Ship Threat
            if ("vessel_name" in item) {
              return (
                <div
                  key={`ticker-ship-${item.id}-${i}`}
                  className="flex items-center space-x-3 px-8 text-sm"
                >
                  <AlertTriangle
                    className={`h-4 w-4 ${item.status === "AT_RISK" ? "text-rose-500" : "text-blue-500"}`}
                  />
                  <span className="font-mono text-slate-200 font-bold uppercase">
                    {item.vessel_name}:
                  </span>
                  <span
                    className={
                      item.status === "AT_RISK"
                        ? "text-rose-400"
                        : "text-blue-400"
                    }
                  >
                    {item.status === "AT_RISK"
                      ? "INTERSECTS THREAT ZONE"
                      : "EVASIVE MANEUVER ENGAGED"}
                  </span>
                </div>
              );
            }

            // Render Zone Threat
            return (
              <div
                key={`ticker-zone-${item.id}-${i}`}
                className="flex items-center space-x-3 px-8 text-sm"
              >
                <CloudLightning className="h-4 w-4 text-amber-500" />
                <span className="font-mono text-amber-500 font-bold uppercase">
                  GLOBAL ADVISORY:
                </span>
                <span className="text-slate-300">
                  {item.name} ({item.threat_type})
                </span>
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
