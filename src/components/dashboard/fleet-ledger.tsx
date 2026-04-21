// components/dashboard/fleet-ledger.tsx
"use client";

import { useState } from "react";
import { useInventory, ShipmentRecord } from "@/hooks/use-inventory";
import { ScheduleFormModal } from "./schedule-form";
import { deleteShipment, updateShipmentStatus } from "@/app/actions/crud";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2, CheckCircle, ChevronRight, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ALL_STATUSES = [
  "SCHEDULED",
  "LOADING",
  "IN_TRANSIT",
  "HALTED",
  "AT_RISK",
  "REROUTED",
  "ARRIVED",
  "DELIVERED",
  "CANCELLED",
];

export function FleetLedger() {
  const { data: inventory, isLoading } = useInventory();
  const queryClient = useQueryClient();
  const [selectedShip, setSelectedShip] = useState<ShipmentRecord | null>(null);

  const handleStatusChange = async (id: string, status: string) => {
    await updateShipmentStatus(id, status);
    queryClient.invalidateQueries({ queryKey: ["fleet-inventory"] });
    queryClient.invalidateQueries({ queryKey: ["fleet-and-risks"] });
    if (selectedShip?.id === id) {
      setSelectedShip({ ...selectedShip, status });
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to cancel and delete this shipment?")) {
      await deleteShipment(id);
      queryClient.invalidateQueries({ queryKey: ["fleet-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["fleet-and-risks"] });
      setSelectedShip(null);
    }
  };

  // --- TIME & STATUS LOGIC FOR THE SELECTED SHIP ---
  const now = new Date().getTime();
  const depTime = new Date(selectedShip?.departure_time || 0).getTime();
  const arrTime = new Date(selectedShip?.target_eta || 0).getTime();
  const currentStatus = selectedShip?.status || "SCHEDULED";

  // 1. STRICT TIME + DB PROGRESSION
  // A ship cannot have departed if the current time is before the departure time!
  const isDeparted =
    now >= depTime &&
    [
      "IN_TRANSIT",
      "HALTED",
      "AT_RISK",
      "REROUTED",
      "ARRIVED",
      "DELIVERED",
    ].includes(currentStatus);
  const isArrived = ["ARRIVED", "DELIVERED"].includes(currentStatus);

  // 2. OVERDUE ANOMALY DETECTION
  // Time passed, but nobody updated the DB from SCHEDULED/LOADING
  const isDepartureDelayed =
    now >= depTime && ["SCHEDULED", "LOADING"].includes(currentStatus);
  // Time passed ETA, but ship hasn't arrived
  const isArrivalDelayed = now >= arrTime && !isArrived;

  return (
    <div className="flex h-full flex-col rounded-xl bg-slate-900 border border-slate-800 shadow-xl overflow-hidden relative">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 bg-slate-950 px-6 py-4 gap-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-300">
            Fleet Inventory Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage active dispatches and financials.
          </p>
        </div>
        <ScheduleFormModal />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="p-8 text-center text-slate-500 animate-pulse font-mono text-sm">
          Loading Enterprise Ledger...
        </div>
      )}

      {/* Responsive Data Grid */}
      <div className="flex-1 overflow-auto p-4 scrollbar-thin scrollbar-thumb-slate-800">
        <div className="hidden lg:grid grid-cols-12 gap-4 px-4 py-2 border-b border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <div className="col-span-3">Vessel / IMO</div>
          <div className="col-span-3">Route</div>
          <div className="col-span-2">Cargo / Value</div>
          <div className="col-span-2">Est. Margin</div>
          <div className="col-span-2">Status</div>
        </div>

        <div className="flex flex-col gap-2 mt-2">
          {inventory?.map((ship) => {
            const margin =
              ship.expected_revenue_usd - ship.base_freight_cost_usd;
            const marginColor =
              margin > 0 ? "text-emerald-400" : "text-rose-400";

            return (
              <div
                key={ship.id}
                onClick={() => setSelectedShip(ship)}
                className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center rounded-lg bg-slate-950/50 border border-slate-800/50 p-4 hover:bg-slate-800 transition-all cursor-pointer group"
              >
                {/* Vessel Info */}
                <div className="col-span-1 lg:col-span-3 flex flex-col">
                  <span className="font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                    {ship.vessel_name}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    IMO: {ship.imo_number}
                  </span>
                </div>

                {/* Route */}
                <div className="col-span-1 lg:col-span-3 flex flex-col">
                  <span className="text-sm text-slate-300 whitespace-nowrap overflow-hidden text-ellipsis">
                    {ship.origin_port} ➔ {ship.destination_port}
                  </span>
                  <span className="text-xs text-slate-500">
                    ETA: {new Date(ship.target_eta).toLocaleDateString()}
                  </span>
                </div>

                {/* Cargo */}
                <div className="col-span-1 lg:col-span-2 flex flex-col">
                  <span className="text-xs font-bold text-slate-400">
                    {ship.cargo_type} ({ship.teu_count} TEU)
                  </span>
                  <span className="text-sm text-slate-300">
                    ${ship.cargo_value_usd.toLocaleString()}
                  </span>
                </div>

                {/* Financials */}
                <div className="col-span-1 lg:col-span-2 flex flex-col">
                  <span className={`text-sm font-bold ${marginColor}`}>
                    {margin > 0 ? "+" : ""}${margin.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">
                    Cost: ${ship.base_freight_cost_usd.toLocaleString()}
                  </span>
                </div>

                {/* Status & Deep Dive indicator */}
                <div className="col-span-1 lg:col-span-2 flex items-center justify-between">
                  <span
                    className={`text-[10px] font-black tracking-widest uppercase px-2 py-1 rounded-md bg-slate-900 border ${
                      ship.status === "AT_RISK"
                        ? "text-rose-500 border-rose-500/50 animate-pulse shadow-[0_0_10px_rgba(225,29,72,0.2)]"
                        : ship.status === "REROUTED"
                          ? "text-blue-400 border-blue-500/50"
                          : "text-emerald-500 border-emerald-500/50"
                    }`}
                  >
                    {ship.status}
                  </span>
                  <ChevronRight className="h-5 w-5 text-slate-600 group-hover:text-emerald-500 transition-colors" />
                </div>
              </div>
            );
          })}

          {inventory?.length === 0 && (
            <div className="text-center py-12 text-slate-500 font-mono text-sm border border-dashed border-slate-800 rounded-lg">
              No active shipments. Click "Schedule Shipment" to dispatch.
            </div>
          )}
        </div>
      </div>

      {/* DETAILED SHIPMENT SLIDE-OUT PANEL */}
      <AnimatePresence>
        {selectedShip && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute top-0 right-0 w-full md:w-96 h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col z-20"
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-950">
              <div>
                <h2 className="text-lg font-black tracking-wider text-slate-100 uppercase">
                  {selectedShip.vessel_name}
                </h2>
                <p className="text-xs font-mono text-slate-500">
                  ID: {selectedShip.id.split("-")[0]}
                </p>
              </div>
              <button
                onClick={() => setSelectedShip(null)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin scrollbar-thumb-slate-800">
              {/* Manual Status Override */}
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 shadow-inner">
                <label className="block text-xs font-bold text-slate-400 mb-2 tracking-widest uppercase">
                  Manual Status Override
                </label>
                <select
                  value={currentStatus}
                  onChange={(e) =>
                    handleStatusChange(selectedShip.id, e.target.value)
                  }
                  className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm font-bold text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Voyage Timeline */}
              <div>
                <h3 className="text-xs font-bold text-slate-400 mb-5 tracking-widest uppercase">
                  Voyage Timeline
                </h3>
                <div className="relative border-l-2 border-slate-800 ml-3 space-y-8">
                  {/* Node 1: Scheduled */}
                  <div className="relative pl-6">
                    <div className="absolute -left-2.25 top-1 h-4 w-4 rounded-full border-2 border-emerald-500 bg-slate-900" />
                    <p className="text-sm font-bold text-slate-200">
                      Scheduled / Loading
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(selectedShip.created_at).toLocaleString()}
                    </p>
                  </div>

                  {/* Node 2: Departed (Strictly DB Dependent) */}
                  <div className="relative pl-6">
                    <div
                      className={`absolute -left-2.25 top-1 h-4 w-4 rounded-full border-2 transition-colors ${
                        isDeparted
                          ? "border-emerald-500 bg-slate-900"
                          : isDepartureDelayed
                            ? "border-amber-500 bg-amber-500/20 animate-pulse shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                            : "border-slate-700 bg-slate-900"
                      }`}
                    />
                    <p
                      className={`text-sm font-bold ${isDeparted ? "text-slate-200" : isDepartureDelayed ? "text-amber-400" : "text-slate-500"}`}
                    >
                      Departed {selectedShip.origin_port}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(selectedShip.departure_time).toLocaleString()}
                    </p>

                    {/* Auto-Generated Warning if DB is lagging behind Real Time */}
                    {isDepartureDelayed && (
                      <div className="mt-2 inline-flex items-center rounded bg-amber-500/10 border border-amber-500/30 px-2 py-1.5 shadow-sm">
                        <span className="text-[10px] font-black tracking-wider uppercase text-amber-500">
                          ⚠️ Departure Overdue. Awaiting DB Update.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Node 3: Anomalies (Only shows if At Risk) */}
                  {currentStatus === "AT_RISK" && (
                    <div className="relative pl-6">
                      <div className="absolute -left-2.25 top-1 h-4 w-4 rounded-full border-2 border-rose-500 bg-rose-500 animate-pulse shadow-[0_0_10px_rgba(225,29,72,0.8)]" />
                      <p className="text-sm font-bold text-rose-400">
                        Threat Intersection Detected
                      </p>
                      <p className="text-xs text-rose-500/70">
                        Awaiting Supervisor Override
                      </p>
                    </div>
                  )}

                  {/* Node 4: Evasions (Only shows if Rerouted) */}
                  {currentStatus === "REROUTED" && (
                    <div className="relative pl-6">
                      <div className="absolute -left-2.25 top-1 h-4 w-4 rounded-full border-2 border-blue-400 bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.6)]" />
                      <p className="text-sm font-bold text-blue-400">
                        Evasive Route Executed
                      </p>
                      <p className="text-xs text-blue-500/70">
                        Proceeding to Waypoint
                      </p>
                    </div>
                  )}

                  {/* Node 5: Arrival (Strictly DB Dependent) */}
                  <div className="relative pl-6">
                    <div
                      className={`absolute -left-2.25 top-1 h-4 w-4 rounded-full border-2 transition-colors ${
                        isArrived
                          ? "border-emerald-500 bg-slate-900"
                          : isArrivalDelayed
                            ? "border-amber-500 bg-amber-500/20 animate-pulse shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                            : "border-slate-700 bg-slate-900"
                      }`}
                    />
                    <p
                      className={`text-sm font-bold ${isArrived ? "text-slate-200" : isArrivalDelayed ? "text-amber-400" : "text-slate-500"}`}
                    >
                      Arrival at {selectedShip.destination_port}
                    </p>
                    <p className="text-xs text-slate-500">
                      Target ETA:{" "}
                      {new Date(selectedShip.target_eta).toLocaleString()}
                    </p>

                    {/* Auto-Generated Warning if DB is lagging behind ETA */}
                    {isArrivalDelayed && (
                      <div className="mt-2 inline-flex items-center rounded bg-amber-500/10 border border-amber-500/30 px-2 py-1.5 shadow-sm">
                        <span className="text-[10px] font-black tracking-wider uppercase text-amber-500">
                          ⚠️ Arrival Overdue. Verify Vessel Location.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="border-t border-slate-800 p-4 bg-slate-950">
              <button
                onClick={() => handleDelete(selectedShip.id)}
                className="w-full flex justify-center items-center rounded bg-rose-500/10 text-rose-500 px-4 py-3 text-sm font-bold tracking-widest border border-rose-500/20 hover:bg-rose-500 hover:text-white transition-all active:scale-95 uppercase"
              >
                <Trash2 className="mr-2 h-4 w-4" /> Cancel & Delete Shipment
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
