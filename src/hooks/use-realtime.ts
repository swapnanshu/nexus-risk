// hooks/use-realtime.ts
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { NexusScore, LocationWithScore } from "@/types";

export function useNexusRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    // 1. Create a channel to listen to the specific table
    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT", // Only listen for new scores
          schema: "public",
          table: "nexus_scores",
        },
        (payload) => {
          const newScore = payload.new as NexusScore;

          // 2. Optimistically update the React Query Cache
          queryClient.setQueryData<LocationWithScore[]>(
            ["nexus-risk-scores"],
            (oldData) => {
              if (!oldData) return oldData;

              // Find the location that this new score belongs to and update it
              return oldData.map((loc) => {
                if (loc.id === newScore.location_id) {
                  return { ...loc, current_score: newScore };
                }
                return loc;
              });
            },
          );

          // Optional: You could trigger a toast notification here
          // toast(`Risk Alert Updated for Location ID: ${newScore.location_id}`);
        },
      )
      .subscribe();

    // 3. Cleanup the subscription when the component unmounts
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
