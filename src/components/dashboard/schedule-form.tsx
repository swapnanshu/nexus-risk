"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Loader2, Anchor, CalendarDays, Clock } from "lucide-react";
import { scheduleShipment } from "@/app/actions/crud";
import { useQueryClient } from "@tanstack/react-query";

const PORTS = [
  "Port of Los Angeles",
  "Port of NY",
  "Panama Canal",
  "Port of London",
  "Port of Singapore",
  "Port of Rotterdam",
  "Port of Miami",
];
const CARGO_TYPES = [
  "ELECTRONICS",
  "PERISHABLE",
  "HAZARDOUS",
  "BULK",
  "APPAREL",
];

export function ScheduleFormModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    // Merge the split Date and Time inputs into a standard ISO string
    const depDate = formData.get("departure_date") as string;
    const depTime = formData.get("departure_time") as string;
    const combinedDepartureTime = new Date(
      `${depDate}T${depTime}`,
    ).toISOString();

    const payload = {
      vessel_name: formData.get("vessel_name") as string,
      imo_number: formData.get("imo_number") as string,
      cargo_type: formData.get("cargo_type") as any,
      teu_count: Number(formData.get("teu_count")),
      cargo_value_usd: Number(formData.get("cargo_value_usd")),
      origin_port: formData.get("origin_port") as string,
      destination_port: formData.get("destination_port") as string,
      departure_time: combinedDepartureTime,
      expected_revenue_usd: Number(formData.get("expected_revenue_usd")),
    };

    const res = await scheduleShipment(payload);

    if (res.success) {
      await queryClient.invalidateQueries({ queryKey: ["fleet-inventory"] });
      await queryClient.invalidateQueries({ queryKey: ["fleet-and-risks"] });
      setIsOpen(false);
    } else {
      setError(res.error || "Failed to schedule shipment.");
    }
    setIsLoading(false);
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-lg hover:bg-emerald-500 transition-all active:scale-95"
      >
        <Plus className="mr-2 h-4 w-4" /> SCHEDULE SHIPMENT
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-950">
                <div className="flex items-center text-slate-100">
                  <Anchor className="mr-2 h-5 w-5 text-emerald-500" />
                  <h2 className="text-lg font-bold uppercase tracking-wide">
                    New Dispatch
                  </h2>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-800">
                {error && (
                  <div className="mb-4 rounded bg-rose-500/10 border border-rose-500/50 p-3 text-sm text-rose-400">
                    {error}
                  </div>
                )}

                <form
                  id="schedule-form"
                  onSubmit={handleSubmit}
                  className="space-y-5"
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Vessel Name
                      </label>
                      <input
                        required
                        name="vessel_name"
                        type="text"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                        placeholder="e.g. Seawise Giant"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        IMO Number
                      </label>
                      <input
                        required
                        name="imo_number"
                        type="text"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                        placeholder="IMO9436856"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Origin Port
                      </label>
                      <select
                        required
                        name="origin_port"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                      >
                        <option value="">Select Origin...</option>
                        {PORTS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Destination Port
                      </label>
                      <select
                        required
                        name="destination_port"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                      >
                        <option value="">Select Destination...</option>
                        {PORTS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 🚀 THE NEW MODERN DATE & TIME PICKER */}
                  <div className="grid grid-cols-2 gap-4 p-4 rounded-lg border border-slate-800/50 bg-slate-950/30">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Departure Date
                      </label>
                      <div className="relative">
                        <CalendarDays className="absolute left-3 top-2.5 h-4 w-4 text-slate-500 pointer-events-none" />
                        <input
                          required
                          name="departure_date"
                          type="date"
                          // The [color-scheme:dark] forces Chrome/Safari to use their dark-mode calendar popups
                          className="w-full rounded bg-slate-950 border border-slate-800 pl-10 pr-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors scheme-dark cursor-pointer"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Departure Time
                      </label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500 pointer-events-none" />
                        <input
                          required
                          name="departure_time"
                          type="time"
                          className="w-full rounded bg-slate-950 border border-slate-800 pl-10 pr-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors scheme-dark cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Cargo Type
                      </label>
                      <select
                        required
                        name="cargo_type"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                      >
                        {CARGO_TYPES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Volume (TEU)
                      </label>
                      <input
                        required
                        name="teu_count"
                        type="number"
                        min="1"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                        placeholder="5000"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Cargo Value ($)
                      </label>
                      <input
                        required
                        name="cargo_value_usd"
                        type="number"
                        min="1000"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                        placeholder="15000000"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">
                        Expected Rev ($)
                      </label>
                      <input
                        required
                        name="expected_revenue_usd"
                        type="number"
                        min="1000"
                        className="w-full rounded bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none transition-colors"
                        placeholder="250000"
                      />
                    </div>
                  </div>
                </form>
              </div>

              <div className="border-t border-slate-800 p-4 bg-slate-950 shadow-[0_-10px_15px_rgba(0,0,0,0.2)] z-10">
                <button
                  form="schedule-form"
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center items-center rounded bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 transition-all active:scale-95"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    "CALCULATE ROUTE & DISPATCH"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
