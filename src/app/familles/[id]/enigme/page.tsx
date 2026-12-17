import { LockKeyholeOpen, Gift } from "lucide-react";
import Link from "next/link";
import Header from "@/components/Header";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import RiddleForm from "./RiddleForm";

export default async function EnigmePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, family } = await requireMember(id);
  const r = await db.riddle.findUnique({
    where: { familyId_authorId: { familyId: id, authorId: user.id } },
    // jamais solutionHash vers le client
    select: { type: true, prompt: true, options: true, hint1: true, hint2: true, solvedAt: true },
  });
  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="familles" />
      <main className="mx-auto px-4 pb-20 pt-10 sm:px-8" style={{ maxWidth: 1200 }}>
        <Link href={`/familles/${id}`} style={{ fontSize: 14 }}>← {family.name}</Link>
        <h1 className="hand mt-2" style={{ fontSize: 56, lineHeight: 1, color: "#0B1D3A" }}>Créer mon énigme</h1>
        <p className="mt-2 max-w-2xl" style={{ color: "#5B6474" }}>
          {family.drawnAt ? "Le tirage t’a désigné quelqu’un, mais son nom reste scellé." : "Le tirage va te désigner quelqu’un."} Écris une énigme : tu découvriras à qui tu offres dès qu’elle sera résolue.
        </p>
        {r?.solvedAt ? (
          <div className="card mt-8 p-8 text-center">
            <LockKeyholeOpen size={44} strokeWidth={1.5} className="mx-auto" style={{ color: "#0F5132" }} aria-hidden="true" />
            <p className="mt-2" style={{ fontSize: 18, fontWeight: 600 }}>Ton énigme a été résolue !</p>
            <Link className="btn btn-o mt-4" href={`/familles/${id}/revelation`}><Gift className="i" aria-hidden="true" />Découvrir à qui j’offre</Link>
          </div>
        ) : (
          <RiddleForm familyId={id} existing={r ? { type: r.type, prompt: r.prompt, options: r.options, hint1: r.hint1 ?? "", hint2: r.hint2 ?? "" } : null} />
        )}
      </main>
    </div>
  );
}
