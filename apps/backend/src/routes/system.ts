import { createRoute } from "@hono/zod-openapi";
import {
  healthResponseSchema,
  readinessErrorSchema,
  readinessSuccessSchema,
} from "@ts-fullstack/shared";

export const healthRoute = createRoute({
  method: "get",
  path: "/api/health",
  tags: ["System"],
  summary: "Check backend health",
  description: "Verifies that the backend service is running.",
  operationId: "getHealth",
  responses: {
    200: {
      description: "Backend is healthy",
      content: {
        "application/json": {
          schema: healthResponseSchema,
        },
      },
    },
  },
});

export const readinessRoute = createRoute({
  method: "get",
  path: "/api/ready",
  tags: ["System"],
  summary: "Check database readiness",
  description: "Verifies connectivity to the PostgreSQL database.",
  operationId: "getReadiness",
  responses: {
    200: {
      description: "Backend and database are ready",
      content: {
        "application/json": {
          schema: readinessSuccessSchema,
        },
      },
    },
    503: {
      description: "Database is unavailable",
      content: {
        "application/json": {
          schema: readinessErrorSchema,
        },
      },
    },
  },
});
