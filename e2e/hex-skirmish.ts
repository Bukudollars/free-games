import type { Page } from "@playwright/test";

// Use the same fixed small encounter as the scripted unit tests in this page only.
export async function openSkirmish(page: Page, seed: number) {
  await page.goto(`/?testMode=true&seed=${seed}`);
  await page.getByTestId("hex-launch").waitFor();
  await page.evaluate(async () => {
    const fixture = "/tests/hex-fixture.ts";
    const { installSkirmish } = await import(fixture);
    installSkirmish();
  });
}
