// app/dashboard/page.tsx
"use client";

import { RiskMap } from "@/components/dashboard/risk-map";
import { ActionCenter } from "@/components/dashboard/action-center";
import { FleetLedger } from "@/components/dashboard/fleet-ledger";
import { RiskTicker } from "@/components/dashboard/risk-ticker";
import { useFleetRealtime } from "@/hooks/use-fleet-realtime";

export default function DashboardPage() {
  // 🚀 Reactivate the Supabase WebSocket Listener for the new database tables!
  useFleetRealtime();

  return (
    <div className="flex h-screen w-full flex-col bg-slate-950 text-slate-200 font-sans selection:bg-emerald-500/30 overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="flex h-12 items-center justify-between bg-slate-950 px-6">
        <div className="flex items-center space-x-2">
          <div className="h-3 w-3 rounded-sm bg-emerald-500 animate-pulse" />
          <h1 className="font-mono text-sm font-bold tracking-widest text-slate-100">
            NEXUS RISK // OPS TERMINAL
          </h1>
        </div>
        <div className="text-xs font-mono text-slate-500">LIVE SYSTEM</div>
      </header>

      {/* 🚀 THE RESURRECTED TICKER */}
      <RiskTicker />

      {/* Main Dashboard Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto flex flex-col max-w-400 gap-4 lg:gap-6">
          {/* TOP HALF: Tactical Command Center */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 min-h-125">
            {/* Map Section */}
            <div className="col-span-1 lg:col-span-8 min-h-100 h-full">
              <RiskMap />
            </div>

            {/* Action Center Section */}
            <div className="col-span-1 lg:col-span-4 min-h-100 h-125 lg:h-full">
              <ActionCenter />
            </div>
          </div>

          {/* BOTTOM HALF: The Enterprise Ledger */}
          <div className="h-auto lg:h-[35vh] min-h-100">
            <FleetLedger />
          </div>
        </div>
      </main>
    </div>
  );
}
