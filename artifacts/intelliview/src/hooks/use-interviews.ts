import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useApi } from "./use-api";
import type { Interview, InterviewWithMessages, InterviewReport, CodeResult } from "@/lib/types";

export function useInterviews() {
  const { apiFetch } = useApi();
  return useQuery({
    queryKey: ["/api/interviews"],
    queryFn: () => apiFetch<Interview[]>("/api/interviews"),
  });
}

export function useInterview(id: number) {
  const { apiFetch } = useApi();
  return useQuery({
    queryKey: ["/api/interviews", id],
    queryFn: () => apiFetch<InterviewWithMessages>(`/api/interviews/${id}`),
    enabled: !!id,
  });
}

export function useCreateInterview() {
  const { apiFetch } = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { topic: string; difficulty: "easy" | "medium" | "hard" }) =>
      apiFetch<Interview>("/api/interviews", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/interviews"] }),
  });
}

export function useCompleteInterview() {
  const { apiFetch } = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<InterviewReport>(`/api/interviews/${id}/complete`, { method: "POST" }),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["/api/interviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/interviews", id] });
    },
  });
}

export function useSubmitCode() {
  const { apiFetch } = useApi();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; code: string; language: string; languageId: number; problem: string; stdin?: string }) =>
      apiFetch<CodeResult>(`/api/interviews/${id}/code`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  });
}
