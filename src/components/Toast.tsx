import { TriangleAlert, CircleCheck } from "lucide-react";
export function Toast({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={`toast ${state.error ? "toast-err" : "toast-ok"}`}>
      {state.error ? <TriangleAlert size={18} aria-hidden="true" /> : <CircleCheck size={18} aria-hidden="true" />}{state.error ?? state.ok}
    </p>
  );
}
