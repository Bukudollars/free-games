import { api } from "./api";

export async function getHealth() {
  const response = await api.api.health.$get();

  if (!response.ok) {
    throw new Error("Health check failed");
  }

  return response.json();
}

export async function getReadiness() {
  const response = await api.api.ready.$get();

  if (!response.ok) {
    throw new Error("Backend is not ready");
  }

  return response.json();
}
