"use client";
import { useActionState } from "react";
import { joinFamily } from "@/app/actions/family";
import { Toast } from "@/components/Toast";
import { Submit } from "@/components/Submit";

export default function JoinButton({ code }: { code: string }) {
  const [state, action] = useActionState(joinFamily, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="code" value={code} />
      <Toast state={state} />
      <Submit>🎄 Rejoindre la famille</Submit>
    </form>
  );
}
