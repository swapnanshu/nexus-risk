// The categorical levels of our synthesized risk
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "EXTREME";

// The shape of a monitored Hub/Location
export interface Location {
  id: string;
  name: string;
  country_code: string;
  lat: number;
  lng: number;
}

// The shape of the final output that the UI will consume
export interface NexusScore {
  id: string;
  location_id: string;
  total_risk_score: number;
  risk_level: RiskLevel;
  geopolitical_component: number;
  climate_component: number;
  urban_component: number;
  summary_reasoning: string;
  calculated_at: string;
}

// Extends the Score with the Location details for the UI
export interface LocationWithScore extends Location {
  current_score?: NexusScore;
}

export interface RiskZone {
  id: string;
  name: string;
  threat_type: "WEATHER" | "CONFLICT" | "PIRACY";
  severity: number;
  area_geojson: any; // GeoJSON Polygon
}

export interface Shipment {
  id: string;
  vessel_name: string;
  status: "NOMINAL" | "AT_RISK" | "REROUTED";
  current_location_geojson: any; // GeoJSON Point
  route_geojson: any; // GeoJSON LineString
}
