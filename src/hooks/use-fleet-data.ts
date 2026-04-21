import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Shipment, RiskZone } from "@/types";

export function useFleetData() {
  return useQuery({
    queryKey: ["fleet-and-risks"],
    queryFn: async () => {
      const [fleetRes, risksRes] = await Promise.all([
        supabase
          .from("live_fleet_geojson")
          .select("*")
          .overrideTypes<Shipment[]>(),
        supabase
          .from("live_risks_geojson")
          .select("*")
          .overrideTypes<RiskZone[]>(),
      ]);

      if (fleetRes.error) throw new Error(fleetRes.error.message);
      if (risksRes.error) throw new Error(risksRes.error.message);

      return {
        fleet: fleetRes.data || [],
        risks: risksRes.data || [],
      };
    },
    refetchInterval: 5000, // Poll every 5 seconds for the demo to show movement
  });
}
