"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchHealthStatus } from "@/services/health.service";

export function useHealthStatus() {
  return useQuery({
    queryKey: ["system-health"],
    queryFn: fetchHealthStatus,
    retry: 0,
  });
}
