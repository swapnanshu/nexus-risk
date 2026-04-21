"use server";

import { createClient } from "@supabase/supabase-js";

// We use the Service Role Key here so the backend can execute the maneuver securely
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function rerouteShipmentAction(shipmentId: string) {
  try {
    // Call the PostgreSQL function we just created
    const { error } = await supabase.rpc("execute_reroute", {
      target_shipment_id: shipmentId,
    });

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    console.error("Reroute Error:", error);
    return { success: false, error: error.message };
  }
}
