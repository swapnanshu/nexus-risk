import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useFleetRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Listen for ANY changes (INSERT, UPDATE, DELETE) to the shipments table
    const channel = supabase
      .channel("fleet-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shipments" },
        (payload) => {
          console.log("Real-time Fleet Update:", payload);
          // Instantly refresh the Map, Action Center, and Ledger
          queryClient.invalidateQueries({ queryKey: ["fleet-and-risks"] });
          queryClient.invalidateQueries({ queryKey: ["fleet-inventory"] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
