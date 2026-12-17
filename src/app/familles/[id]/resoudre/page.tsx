import { Dices, PenLine } from "lucide-react";
import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { RIDDLE_TYPES, MAX_TRIES, HINT1_AFTER, HINT2_AFTER } from "@/lib/riddle";
import { GiftLogo } from "@/components/Logo";
import SolveForm from "./SolveForm";

export default async function ResoudrePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, family } = await requireMember(id);
  const a = family.drawnAt ? await db.assignment.findUnique({ where: { familyId_recipientId: { familyId: id, recipientId: user.id } } }) : null;
  // Sélection explicite : ni solutionHash, ni auteur ne partent vers le client
  const r = a ? await db.riddle.findUnique({
    where: { familyId_authorId: { familyId: id, authorId: a.santaId } },
    select: { type: true, prompt: true, options: true, hint1: true, hint2: true, failedTries: true, solvedAt: true },
  }) : null;

  const shell = (children: React.ReactNode) => (
    <div className="relative min-h-screen overflow-hidden" style={{ background: "#0B1D3A", color: "#FFF8E7" }}>
      <div className="snow" aria-hidden="true" />
      <header className="relative mx-auto flex flex-wrap items-center gap-4 px-4 sm:px-8" style={{ maxWidth: 1100, minHeight: 72 }}>
        <Link href="/" className="flex items-center gap-2.5" style={{ color: "#FFF8E7", textDecoration: "none" }}><GiftLogo /><span className="hand" style={{ fontSize: 26 }}>Village</span></Link>
        <p className="ml-auto" style={{ fontSize: 14, color: "#AFBBD0" }}>{family.name} · salle d’escape</p>
      </header>
      <main className="relative mx-auto px-4 pb-16 pt-6 sm:px-8" style={{ maxWidth: 1100 }}>{children}</main>
    </div>
  );

  if (!family.drawnAt) return shell(
    <div className="mx-auto max-w-xl py-16 text-center">
      <Dices size={56} strokeWidth={1.5} className="mx-auto" style={{ color: "#D4A017" }} aria-hidden="true" />
      <h1 className="hand mt-4" style={{ fontSize: 48 }}>Le tirage n’a pas encore eu lieu</h1>
      <p className="mt-3" style={{ color: "#C9D3E3" }}>Reviens quand l’admin aura lancé le tirage : ton énigme t’attendra ici.</p>
      <Link className="btn btn-o mt-6" href={`/familles/${id}`}>Retour à la famille</Link>
    </div>);

  if (!r) return shell(
    <div className="mx-auto max-w-xl py-16 text-center">
      <PenLine size={56} strokeWidth={1.5} className="mx-auto" style={{ color: "#D4A017" }} aria-hidden="true" />
      <h1 className="hand mt-4" style={{ fontSize: 48 }}>Ton père Noël cherche l’inspiration</h1>
      <p className="mt-3" style={{ color: "#C9D3E3" }}>Son énigme n’est pas encore arrivée à la poste. Reviens un peu plus tard !</p>
      <Link className="btn btn-o mt-6" href={`/familles/${id}`}>Retour à la famille</Link>
    </div>);

  const hints = [
    { title: `Indice 1 · après ${HINT1_AFTER} essais`, text: r.failedTries >= HINT1_AFTER ? r.hint1 : null, has: !!r.hint1 },
    { title: `Indice 2 · après ${HINT2_AFTER} essais`, text: r.failedTries >= HINT2_AFTER ? r.hint2 : null, has: !!r.hint2 },
  ].filter((h) => h.has);
  const lines = r.prompt.split("\n");
  const statement = ["ANAGRAM", "CAESAR"].includes(r.type) ? lines.slice(0, -1).join("\n") : r.type === "EMOJI" ? "Devine ce que cache ce rébus :" : r.prompt;
  const big = ["ANAGRAM", "CAESAR"].includes(r.type) ? lines[lines.length - 1] : r.type === "EMOJI" ? r.prompt : null;

  return shell(
    <SolveForm
      familyId={id}
      type={r.type}
      typeLabel={RIDDLE_TYPES[r.type].label}
      statement={statement}
      big={big}
      options={r.options}
      initial={{ tries: r.failedTries, solved: !!r.solvedAt, locked: !r.solvedAt && r.failedTries >= MAX_TRIES }}
      maxTries={MAX_TRIES}
      hints={hints.map((h) => ({ title: h.title, text: h.text }))}
    />);
}
