// hooks/use-risk-data.ts
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { LocationWithScore, NexusScore } from "@/types";

// 1. Explicitly define the shape of our spatial location query
interface LocationQueryData {
  id: string;
  name: string;
  country_code: string;
  lat: number;
  lng: number;
}

const fetchLatestScores = async (): Promise<LocationWithScore[]> => {
  // 2. Fetch locations and FORCE the return type to our interface
  const { data: locations, error: locError } = await supabase
    .from("locations")
    .select("id, name, country_code, lat, lng")
    .overrideTypes<LocationQueryData[]>();

  if (locError) throw new Error(locError.message);
  if (!locations) return [];

  // 3. Fetch scores and FORCE the return type to NexusScore
  const { data: latestScores, error: scoreError } = await supabase
    .from("nexus_scores")
    .select("*")
    .order("calculated_at", { ascending: false })
    .overrideTypes<NexusScore[]>();

  if (scoreError) throw new Error(scoreError.message);
  if (!latestScores) return [];

  // 4. Map the data together (TypeScript now perfectly understands `loc` and `s`)
  return locations.map((loc) => {
    // Find the most recent score for this specific location
    const score = latestScores.find((s) => s.location_id === loc.id);

    return {
      id: loc.id,
      name: loc.name,
      country_code: loc.country_code,
      lat: loc.lat,
      lng: loc.lng,
      current_score: score, // This is now safely typed as NexusScore | undefined
    };
  });
};

export function useRiskData() {
  return useQuery({
    queryKey: ["nexus-risk-scores"],
    queryFn: fetchLatestScores,
    refetchInterval: false, // We rely on WebSockets from use-realtime.ts
  });
}
