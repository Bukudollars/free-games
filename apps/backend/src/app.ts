import { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { sql } from "drizzle-orm";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
import { db } from "./db/client.js";
import { healthRoute, readinessRoute } from "./routes/system.js";

const api = new OpenAPIHono();

api.use("*", requestId());
api.use("*", logger());

export const app = api
  .openapi(healthRoute, (c) => {
    return c.json(
      {
        status: "ok",
        service: "backend",
        timestamp: new Date().toISOString(),
      },
      200,
    );
  })
  .openapi(readinessRoute, async (c) => {
    try {
      await db.execute(sql`SELECT 1`);

      return c.json(
        {
          status: "ok",
          service: "backend",
          database: "connected",
          timestamp: new Date().toISOString(),
        },
        200,
      );
    } catch (error) {
      console.error("Database readiness check failed", error);

      return c.json(
        {
          status: "error",
          service: "backend",
          database: "disconnected",
          timestamp: new Date().toISOString(),
        },
        503,
      );
    }
  });

if (process.env.NODE_ENV !== "production") {
  app.doc31("/api/openapi.json", {
    openapi: "3.1.0",
    info: {
      title: "TypeScript Full Stack API",
      version: "0.1.0",
      description: "API reference for the full-stack development template.",
    },
    servers: [
      {
        url: "/",
        description: "Current server",
      },
    ],
  });

  app.get(
    "/api/docs",
    async (c, next) => {
      await next();
      // Declare the icon before Scalar loads so browsers skip the /favicon.ico fallback.
      const html = await c.res.text();
      c.res = c.html(
        html.replace(
          "</head>",
          '<link rel="icon" type="image/svg+xml" href="/favicon.svg" /></head>',
        ),
      );
    },
    Scalar({
      url: "/api/openapi.json",
      pageTitle: "TypeScript Full Stack API",
    }),
  );
}

export type AppType = typeof app;
