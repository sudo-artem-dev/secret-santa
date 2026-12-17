"use client";
import { useFormStatus } from "react-dom";

export function Submit({ children, className = "btn btn-p", pendingText, disabled }: { children: React.ReactNode; className?: string; pendingText?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending || disabled} aria-busy={pending}>
      {pending ? <><span className="spin" />{pendingText ?? "Un instant…"}</> : children}
    </button>
  );
}
