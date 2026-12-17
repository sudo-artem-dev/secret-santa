export function Toast({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={`toast ${state.error ? "toast-err" : "toast-ok"}`}>
      {state.error ? "⚠️ " : "✅ "}{state.error ?? state.ok}
    </p>
  );
}
