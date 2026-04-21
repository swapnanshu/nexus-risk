import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

// 1. Define the exact shape of our Enterprise Shipment Ledger
export interface ShipmentRecord {
  id: string;
  vessel_name: string;
  imo_number: string;
  cargo_type: string;
  teu_count: number;
  cargo_value_usd: number;
  origin_port: string;
  destination_port: string;
  departure_time: string;
  target_eta: string;
  base_freight_cost_usd: number;
  expected_revenue_usd: number;
  status: string;
  threat_exposure_km: number;
  ignore_risk: boolean;
  created_at: string;
}

export function useInventory() {
  return useQuery({
    queryKey: ["fleet-inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shipments")
        .select("*")
        .order("created_at", { ascending: false })
        .returns<ShipmentRecord[]>(); // 2. FORCE TypeScript to recognize the structure

      if (error) throw new Error(error.message);
      return data || [];
    },
    // Poll every 5s to keep the ledger in sync with the map automations
    refetchInterval: 5000,
  });
}
