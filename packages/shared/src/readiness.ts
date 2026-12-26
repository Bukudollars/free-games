import { z } from "zod";

export const readinessSuccessSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
  database: z.literal("connected"),
  timestamp: z.string(),
});

export const readinessErrorSchema = z.object({
  status: z.literal("error"),
  service: z.string(),
  database: z.literal("disconnected"),
  timestamp: z.string(),
});

export const readinessResponseSchema = z.discriminatedUnion("status", [
  readinessSuccessSchema,
  readinessErrorSchema,
]);

export type ReadinessSuccess = z.infer<typeof readinessSuccessSchema>;
export type ReadinessError = z.infer<typeof readinessErrorSchema>;
export type ReadinessResponse = z.infer<typeof readinessResponseSchema>;
