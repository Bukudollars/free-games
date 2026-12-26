import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "../src/health.js";

describe("healthResponseSchema", () => {
  it("accepts a valid health response", () => {
    const response = {
      status: "ok",
      service: "backend",
      timestamp: "2026-12-25T00:00:00.000Z",
    };

    expect(healthResponseSchema.parse(response)).toEqual(response);
  });

  it("rejects an invalid status", () => {
    expect(
      healthResponseSchema.safeParse({
        status: "error",
        service: "backend",
        timestamp: "2026-12-25T00:00:00.000Z",
      }).success,
    ).toBe(false);
  });

  it("rejects missing required fields", () => {
    expect(
      healthResponseSchema.safeParse({
        status: "ok",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid timestamp type", () => {
    expect(
      healthResponseSchema.safeParse({
        status: "ok",
        service: "backend",
        timestamp: 12345,
      }).success,
    ).toBe(false);
  });
});
