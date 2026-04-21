import { z } from "zod";

// Open-Meteo Response Schema
export const OpenMeteoSchema = z.object({
  current_weather: z
    .object({
      temperature: z.number(),
      windspeed: z.number(),
      weathercode: z.number(), // Used to determine storm severity
    })
    .catch({ temperature: 0, windspeed: 0, weathercode: 0 }), // Graceful degradation
});

// OpenAQ Response Schema (Air Quality)
export const OpenAQSchema = z.object({
  results: z
    .array(
      z.object({
        measurements: z.array(
          z.object({
            parameter: z.string(),
            value: z.number(),
          }),
        ),
      }),
    )
    .catch([]),
});

// GDELT (Simulated JSON Feed Schema for Geopolitical Events)
export const GDELTSchema = z.object({
  events: z
    .array(
      z.object({
        GoldsteinScale: z.number(), // GDELT's stability metric (-10 to +10)
        AvgTone: z.number(), // Sentiment of the news
      }),
    )
    .catch([]),
});
