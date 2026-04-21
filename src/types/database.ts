// types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      locations: {
        Row: {
          id: string;
          name: string;
          country_code: string;
          coordinates: unknown; // PostGIS Geography type
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          country_code: string;
          coordinates: unknown;
          created_at?: string;
        };
        Update: {
          name?: string;
          country_code?: string;
          coordinates?: unknown;
        };
      };
      nexus_scores: {
        Row: {
          id: string;
          location_id: string;
          total_risk_score: number;
          risk_level: "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
          geopolitical_component: number;
          climate_component: number;
          urban_component: number;
          summary_reasoning: string;
          calculated_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          total_risk_score: number;
          risk_level: "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
          geopolitical_component: number;
          climate_component: number;
          urban_component: number;
          summary_reasoning: string;
          calculated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["nexus_scores"]["Insert"]>;
      };
    };
  };
}
