import { healthResponseSchema } from "@ts-fullstack/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { db } from "../src/db/client.js";

vi.mock("../src/db/client.js", () => ({
  db: {
    execute: vi.fn(),
  },
}));

describe("Backend API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns a valid health response", async () => {
    const response = await app.request("/api/health");

    expect(response.status).toBe(200);
    expect(healthResponseSchema.safeParse(await response.json()).success).toBe(true);
  });

  it("includes a request ID", async () => {
    const response = await app.request("/api/health");

    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("reports readiness when the database is available", async () => {
    vi.mocked(db.execute).mockResolvedValue({} as Awaited<ReturnType<typeof db.execute>>);

    const response = await app.request("/api/ready");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "ok",
      service: "backend",
      database: "connected",
    });
  });

  it("reports unavailable when the database fails", async () => {
    vi.mocked(db.execute).mockRejectedValue(new Error("Database unavailable"));

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = await app.request("/api/ready");

      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({
        status: "error",
        service: "backend",
        database: "disconnected",
      });
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it("returns 404 for an unknown route", async () => {
    const response = await app.request("/api/nonexistent");

    expect(response.status).toBe(404);
  });

  it("generates a valid OpenAPI document", async () => {
    const response = await app.request("/api/openapi.json");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      openapi: "3.1.0",
      info: {
        title: "TypeScript Full Stack API",
        version: "0.1.0",
      },
    });
  });

  it("documents health and readiness endpoints", async () => {
    const response = await app.request("/api/openapi.json");
    const document = await response.json();

    expect(document.paths["/api/health"].get.responses["200"]).toBeDefined();

    expect(document.paths["/api/ready"].get.responses["200"]).toBeDefined();

    expect(document.paths["/api/ready"].get.responses["503"]).toBeDefined();
  });

  it("serves the interactive API documentation", async () => {
    const response = await app.request("/api/docs");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    const html = await response.text();
    expect(html).toContain("/api/openapi.json");
    expect(html.split("</head>")[0]).toContain(
      'rel="icon" type="image/svg+xml" href="/favicon.svg"',
    );
  });
});
