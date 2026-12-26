import type { AppType } from "@ts-fullstack/backend";
import { hc } from "hono/client";

export const api = hc<AppType>("/");
