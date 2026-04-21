// components/dashboard/risk-map.tsx
"use client";

import { useState } from "react";
import Map, { Source, Layer, Marker } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useFleetData } from "@/hooks/use-fleet-data";
import { Anchor, Ship } from "lucide-react";
import { PORT_COORDINATES } from "@/lib/constants";

export function RiskMap() {
  const { data, isLoading } = useFleetData();

  // 1. Create Controlled Viewport State
  const [viewState, setViewState] = useState({
    longitude: -65,
    latitude: 25,
    zoom: 3,
  });

  if (isLoading)
    return (
      <div className="h-full w-full flex items-center justify-center bg-slate-900 animate-pulse text-slate-500">
        Initializing Fleet Uplink...
      </div>
    );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800">
      <Map
        {...viewState} // 2. Pass the state directly
        onMove={(evt) => setViewState(evt.viewState)} // 3. Update state on user drag
        mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
        interactive={true}
        dragPan={true}
        scrollZoom={true}
      >
        {/* Draw Risk Polygons */}
        {data?.risks.map((risk) => (
          <Source
            key={`risk-${risk.id}`}
            type="geojson"
            data={risk.area_geojson}
          >
            <Layer
              id={`risk-layer-${risk.id}`}
              type="fill"
              paint={{
                "fill-color":
                  risk.threat_type === "WEATHER" ? "#3b82f6" : "#ef4444",
                "fill-opacity": 0.2,
                "fill-outline-color": "#ffffff",
              }}
            />
          </Source>
        ))}

        {/* 🚀 EXPLICIT HIGH-CONTRAST PORT MARKERS */}
        {Object.entries(PORT_COORDINATES).map(([portName, coords]) => (
          <Marker
            key={`port-${portName}`}
            longitude={coords[0]}
            latitude={coords[1]}
            anchor="center"
          >
            <div className="flex flex-col items-center justify-center pointer-events-none z-0">
              {/* High-Contrast Anchor Circle */}
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 border-2 border-slate-900 shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                <Anchor className="h-3.5 w-3.5 text-slate-900" />
              </div>

              {/* Crisp, Glowing Text */}
              <span className="mt-1 text-[11px] font-black tracking-widest text-white drop-shadow-[0_2px_4px_rgba(0,0,0,1)] uppercase whitespace-nowrap bg-slate-950/60 px-1.5 py-0.5 rounded">
                {portName.replace("Port of ", "")}
              </span>
            </div>
          </Marker>
        ))}

        {/* Draw Routes */}
        {data?.fleet.map((ship) => (
          <Source
            key={`route-${ship.id}`}
            type="geojson"
            data={ship.route_geojson}
          >
            <Layer
              id={`route-layer-${ship.id}`}
              type="line"
              paint={{
                "line-color":
                  ship.status === "AT_RISK"
                    ? "#ef4444"
                    : ship.status === "REROUTED"
                      ? "#3b82f6"
                      : "#10b981",
                "line-width": 2,
                "line-dasharray": [2, 2],
              }}
            />
          </Source>
        ))}

        {/* INTERACTIVE MARKERS WITH TOOLTIPS */}
        {data?.fleet.map((ship, index) => {
          const [baseLng, baseLat] = ship.current_location_geojson.coordinates;
          const isAtRisk = ship.status === "AT_RISK";

          // FIX: Apply a tiny visual offset so ships at the exact same port fan out into a circle
          const angle = index * (Math.PI / 4); // Distribute in a circle
          const offset = 0.5; // roughly 50km visual offset for visibility at global zoom
          const lng = baseLng + Math.cos(angle) * offset;
          const lat = baseLat + Math.sin(angle) * offset;

          return (
            <Marker
              key={`marker-${ship.id}`}
              longitude={lng}
              latitude={lat}
              anchor="bottom"
            >
              <div className="group relative flex flex-col items-center cursor-pointer">
                {/* Ship Icon */}
                <div
                  className={`rounded-full p-1 border-2 bg-slate-950 ${isAtRisk ? "border-rose-500 text-rose-500 shadow-[0_0_15px_rgba(225,29,72,0.8)]" : "border-emerald-500 text-emerald-500"}`}
                >
                  <Ship className="h-4 w-4" />
                </div>

                {/* Permanent Label */}
                <span className="mt-1 font-mono text-[10px] font-bold text-slate-300 bg-slate-900/80 px-1 rounded">
                  {ship.vessel_name}
                </span>

                {/* Hover Tooltip Details */}
                <div className="absolute bottom-full mb-2 hidden w-56 flex-col rounded bg-slate-950 p-3 text-xs border border-slate-700 shadow-2xl group-hover:flex z-50">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-800">
                    <span className="font-bold text-slate-100 uppercase">
                      {ship.vessel_name}
                    </span>
                    <span
                      className={`font-bold ${isAtRisk ? "text-rose-500" : "text-emerald-500"}`}
                    >
                      {ship.status}
                    </span>
                  </div>
                  <span className="text-slate-400 mb-1">
                    <strong className="text-slate-300">Lat/Lng:</strong>{" "}
                    {lat.toFixed(2)}, {lng.toFixed(2)}
                  </span>
                  {isAtRisk && (
                    <span className="text-rose-400 font-semibold bg-rose-500/10 p-1 rounded mt-1">
                      ⚠️ Intersects Threat Zone
                    </span>
                  )}
                </div>
              </div>
            </Marker>
          );
        })}
      </Map>
    </div>
  );
}
