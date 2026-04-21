// app/api/cron/ingest/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { OpenMeteoSchema, OpenAQSchema, GDELTSchema } from "@/lib/validations";
import { calculateNexusScore } from "@/lib/risk-engine";

// Initialize Supabase with the SERVICE_ROLE key to bypass RLS for inserts
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// 1. Define the exact shape of the data returned by our custom select query
interface LocationQueryData {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export async function GET(request: Request) {
  // Security Check
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 2. Fetch locations and explicitly cast the return type to our defined interface
    // Note: We use `returns<LocationQueryData[]>()` to tell TS what to expect
    const { data: locations, error: locError } = await supabase
      .from("locations")
      .select("id, name, lat, lng")
      .overrideTypes<LocationQueryData[]>();

    if (locError) {
      console.error("SUPABASE DB ERROR:", locError);
      throw new Error(`DB Error: ${locError.message}`);
    }
    if (!locations || locations.length === 0) {
      throw new Error("No locations found. Did you run the SQL INSERT script?");
    }

    // 3. Now TypeScript knows `loc` is of type `LocationQueryData`
    for (const loc of locations) {
      // The error should now be gone because `loc.lat` and `loc.lng` are defined
      const meteoUrl = `${process.env.OPEN_METEO_URL}/forecast?latitude=${loc.lat}&longitude=${loc.lng}&current_weather=true`;
      const aqUrl = `${process.env.OPEN_AQ_URL}/latest?coordinates=${loc.lat},${loc.lng}&radius=10000`;
      const gdeltUrl = `${process.env.GDELT_API_URL}?query=${loc.name}&format=json`;

      // Concurrent Fetching
      const [meteoRes, aqRes, gdeltRes] = await Promise.allSettled([
        fetch(meteoUrl).then((res) => res.json()),
        fetch(aqUrl).then((res) => res.json()),
        fetch(gdeltUrl)
          .then((res) => res.json())
          .catch(() => ({ events: [] })),
      ]);

      // Validation & Normalization
      let climateScore = 0,
        urbanScore = 0,
        geoScore = 0;

      if (meteoRes.status === "fulfilled") {
        const parsed = OpenMeteoSchema.parse(meteoRes.value);
        climateScore = Math.min(
          (parsed.current_weather.windspeed / 40) * 100,
          100,
        );
      }

      if (aqRes.status === "fulfilled") {
        const parsed = OpenAQSchema.parse(aqRes.value);
        const pm25 =
          parsed.results[0]?.measurements.find((m) => m.parameter === "pm25")
            ?.value || 0;
        urbanScore = Math.min((pm25 / 150) * 100, 100);
      }

      if (gdeltRes.status === "fulfilled") {
        const parsed = GDELTSchema.parse(gdeltRes.value);
        const avgScale = parsed.events[0]?.GoldsteinScale || 0;
        geoScore = Math.min(Math.max(0, 50 - avgScale * 5), 100);
      }

      // Calculate The Nexus Score
      const nexusData = calculateNexusScore(geoScore, climateScore, urbanScore);

      // Insert the Final Result
      await supabase.from("nexus_scores").insert({
        location_id: loc.id,
        total_risk_score: nexusData.totalRiskScore,
        risk_level: nexusData.riskLevel,
        geopolitical_component: nexusData.geopoliticalComponent,
        climate_component: nexusData.climateComponent,
        urban_component: nexusData.urbanComponent,
        summary_reasoning: nexusData.summaryReasoning,
      });
    }

    return NextResponse.json({ success: true, processed: locations.length });
  } catch (error) {
    console.error("CRON Ingestion Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
