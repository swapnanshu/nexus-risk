// app/actions/crud.ts
"use server";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { PORT_COORDINATES } from "@/lib/constants";

// We use the Service Role Key so the backend can execute logic securely bypassing RLS
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// 1. Enterprise Input Validation Schema
const CreateShipmentSchema = z.object({
  vessel_name: z.string().min(2, "Vessel name is required"),
  imo_number: z.string().min(7, "Valid IMO required"),
  cargo_type: z.enum([
    "ELECTRONICS",
    "PERISHABLE",
    "HAZARDOUS",
    "BULK",
    "APPAREL",
  ]),
  teu_count: z.number().min(1).max(25000),
  cargo_value_usd: z.number().min(1000),
  origin_port: z.string(),
  destination_port: z.string(),
  departure_time: z.string(), // ISO Date string
  expected_revenue_usd: z.number().min(1000),
});

// Helper: Calculate rough distance between two coordinates in Nautical Miles (Haversine formula approximation)
function calculateNauticalMiles(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
) {
  const R = 3440.065; // Radius of earth in Nautical Miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ============================================================================
// CREATE: Schedule a New Shipment
// ============================================================================
export async function scheduleShipment(
  formData: z.infer<typeof CreateShipmentSchema>,
) {
  try {
    // 1. Validate Input
    const data = CreateShipmentSchema.parse(formData);

    const originCoords = PORT_COORDINATES[data.origin_port];
    const destCoords = PORT_COORDINATES[data.destination_port];

    if (!originCoords || !destCoords) {
      throw new Error("Invalid Port Selection");
    }

    // Prevent zero-distance geometry errors
    if (data.origin_port === data.destination_port) {
      throw new Error("Origin and Destination ports must be different.");
    }

    // 2. Smart Math: Calculate Distance, Cost, and ETA
    const distanceNM = calculateNauticalMiles(
      originCoords[0],
      originCoords[1],
      destCoords[0],
      destCoords[1],
    );

    // Assume average cargo ship speed is 20 knots (Nautical Miles per hour)
    const hoursInTransit = distanceNM / 20;
    const targetEta = new Date(
      new Date(data.departure_time).getTime() + hoursInTransit * 60 * 60 * 1000,
    );

    // Adjusted to a realistic $0.05 per TEU per Nautical Mile
    const baseFreightCost = 500 + 0.05 * data.teu_count * distanceNM;

    // 3. Construct WKT (Well-Known Text) Strings
    // WKT is the absolute safest way to insert spatial data into PostGIS via Supabase
    const planned_route_wkt = `LINESTRING(${originCoords[0]} ${originCoords[1]}, ${destCoords[0]} ${destCoords[1]})`;
    const current_location_wkt = `POINT(${originCoords[0]} ${originCoords[1]})`;

    // 4. Insert into Database
    const { error } = await supabase.from("shipments").insert({
      vessel_name: data.vessel_name,
      imo_number: data.imo_number,
      cargo_type: data.cargo_type,
      teu_count: data.teu_count,
      cargo_value_usd: data.cargo_value_usd,
      origin_port: data.origin_port,
      destination_port: data.destination_port,
      departure_time: data.departure_time,
      target_eta: targetEta.toISOString(),
      base_freight_cost_usd: baseFreightCost,
      expected_revenue_usd: data.expected_revenue_usd,
      planned_route: planned_route_wkt, // Passes WKT String
      current_location: current_location_wkt, // Instantly place ship at origin
      status: "SCHEDULED",
    });

    if (error) throw new Error(error.message);

    // Force Next.js to update the UI
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    console.error("Create Shipment Error:", error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// UPDATE: Change Shipment Status (e.g. Set to IN_TRANSIT, HALTED, DELIVERED)
// ============================================================================
export async function updateShipmentStatus(id: string, newStatus: string) {
  try {
    const { error } = await supabase
      .from("shipments")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw new Error(error.message);

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ============================================================================
// UPDATE: Execute Reroute Maneuver (Trigger Postgres RPC)
// ============================================================================
export async function rerouteShipmentAction(shipmentId: string) {
  try {
    // Call the PostgreSQL function we created to mathematically bend the route
    const { error } = await supabase.rpc("execute_reroute", {
      target_shipment_id: shipmentId,
    });

    if (error) throw error;

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    console.error("Reroute Error:", error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// DELETE: Cancel/Remove Shipment
// ============================================================================
export async function deleteShipment(id: string) {
  try {
    const { error } = await supabase.from("shipments").delete().eq("id", id);

    if (error) throw new Error(error.message);

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ============================================================================
// UPDATE: Proceed with Caution (Ignore Risk)
// ============================================================================
export async function proceedWithCautionAction(id: string) {
  try {
    const { error } = await supabase
      .from("shipments")
      .update({
        status: "IN_TRANSIT",
        ignore_risk: true, // Tells the database trigger to stop alarming
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw new Error(error.message);

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
