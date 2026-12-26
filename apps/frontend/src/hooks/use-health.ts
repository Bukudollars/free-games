import { useQuery } from "@tanstack/react-query";
import { getHealth, getReadiness } from "@/lib/health";

export function useHealth() {
  return useQuery({
    queryKey: ["system", "health"],
    queryFn: getHealth,
  });
}

export function useReadiness() {
  return useQuery({
    queryKey: ["system", "readiness"],
    queryFn: getReadiness,
    refetchInterval: 30_000,
  });
}
