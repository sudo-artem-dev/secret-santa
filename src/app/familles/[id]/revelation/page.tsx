import { Dices, Mail, LockKeyhole } from "lucide-react";
import { InterestIcon } from "@/components/InterestIcon";
import Link from "next/link";
import Header from "@/components/Header";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRevealed, AUTO_REVEAL_DAYS, MAX_TRIES } from "@/lib/riddle";
import { interestLabels } from "@/lib/interests-db";
import { fmtDate } from "@/lib/format";
import gifts from "@/data/gifts.json";
import GiftReveal from "./GiftReveal";

const TIERS = [
  { max: 5, label: "Jusqu’à 5 €", note: "Petite attention" },
  { max: 10, label: "Jusqu’à 10 €", note: "Le juste milieu" },
  { max: 20, label: "Jusqu’à 20 €", note: "Le beau cadeau" },
];

export default async function RevelationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, family } = await requireMember(id);
  const a = family.drawnAt ? await db.assignment.findUnique({ where: { familyId_santaId: { familyId: id, santaId: user.id } } }) : null;
  const myRiddle = await db.riddle.findUnique({ where: { familyId_authorId: { familyId: id, authorId: user.id } }, select: { solvedAt: true, failedTries: true } });
  const revealed = !!a && isRevealed(myRiddle, family.eventDate);

  // Le nom du destinataire n'est chargé QUE si la révélation est autorisée côté serveur
  const recipient = revealed && a ? family.members.find((m) => m.userId === a.recipientId) ?? null : null;

  const why = myRiddle?.solvedAt ? `Ton énigme a été résolue en ${myRiddle.failedTries + 1} essai${myRiddle.failedTries ? "s" : ""}`
    : myRiddle && myRiddle.failedTries >= MAX_TRIES ? `Ton énigme a résisté à ${MAX_TRIES} essais… mais le père Noël a pitié`
    : `L’échange approche (J-${AUTO_REVEAL_DAYS}) : révélation automatique`;

  const labels = await interestLabels();
  const interestLabel = (k: string) => labels[k] ?? k;
  const ideas = recipient
    ? TIERS.filter((t, i) => i === 0 || TIERS[i - 1].max < family.budget).map((t, i, arr) => {
        const min = i === 0 ? 0 : arr[i - 1].max;
        const cap = Math.min(t.max, family.budget);
        const pool = (recipient.interests.length ? recipient.interests : ["the", "lecture", "jeux"]).flatMap((k) =>
          ((gifts as Record<string, { t: string; price: number }[]>)[k] ?? []).map((g) => ({ ...g, why: interestLabel(k), k })));
        const items = pool.filter((g) => g.price > min && g.price <= cap).slice(0, 4);
        return { ...t, label: cap < t.max ? `Jusqu’à ${cap} €` : t.label, items };
      }).filter((c) => c.items.length)
    : [];

  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="familles" />
      <main className="mx-auto px-4 pb-20 pt-10 sm:px-8" style={{ maxWidth: 1100 }}>
        <Link href={`/familles/${id}`} style={{ fontSize: 14 }}>← {family.name}</Link>
        {!family.drawnAt ? (
          <Empty icon={<Dices size={52} strokeWidth={1.5} className="mx-auto" aria-hidden="true" />} title="Le tirage n’a pas encore eu lieu" text="Tu découvriras ici à qui tu offres, une fois ton énigme résolue." id={id} />
        ) : !myRiddle ? (
          <Empty icon={<Mail size={52} strokeWidth={1.5} className="mx-auto" aria-hidden="true" />} title="Écris d’abord ton énigme" text="Ton destinataire doit la résoudre pour lever le mystère." id={id} cta={{ href: `/familles/${id}/enigme`, label: "Écrire mon énigme" }} />
        ) : !recipient ? (
          <Empty icon={<LockKeyhole size={52} strokeWidth={1.5} className="mx-auto" aria-hidden="true" />} title="Le nom est encore scellé" text={`Ton destinataire n’a pas encore résolu ton énigme. Patience ! Révélation automatique à J-${AUTO_REVEAL_DAYS} si elle reste fermée.`} id={id} />
        ) : (
          <>
            <GiftReveal reason={why} name={recipient.user.name} />
            <p className="mx-auto mt-4 max-w-xl text-center" style={{ color: "#5B6474" }}>Garde le secret jusqu’au {fmtDate(family.eventDate)} !</p>
            <section className="card mt-10 p-6 sm:p-8">
              <h2 style={{ fontSize: 20, fontWeight: 600 }}>Ce qu’aime {recipient.user.name}</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {recipient.interests.length ? recipient.interests.map((k) => <span key={k} className="tag gap-2"><InterestIcon k={k} />{interestLabel(k)}</span>)
                  : <p style={{ color: "#5B6474" }}>{recipient.user.name} n’a pas rempli ses intérêts… improvise !</p>}
              </div>
            </section>
            <section className="mt-8">
              <h2 style={{ fontSize: 20, fontWeight: 600 }}>Idées cadeaux</h2>
              <p style={{ fontSize: 14, color: "#5B6474" }}>Budget de « {family.name} » : {family.budget} € maximum</p>
              <div className="mt-4 grid gap-6 md:grid-cols-3">
                {ideas.map((col) => (
                  <div key={col.label} className="card p-5">
                    <p style={{ fontWeight: 700, fontSize: 18 }}>{col.label}</p>
                    <p style={{ fontSize: 13, color: "#5B6474" }}>{col.note}</p>
                    <ul className="mt-4 flex flex-col gap-3">
                      {col.items.map((it) => (
                        <li key={it.t} className="rounded-xl p-3" style={{ background: "#FBF3E0" }}>
                          <p style={{ fontWeight: 600 }}>{it.t}</p>
                          <p style={{ fontSize: 13, color: "#5B6474" }}><span className="inline-flex items-center gap-1.5">≈ {it.price} € · <InterestIcon k={it.k} size={13} />{it.why}</span></p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function Empty({ icon, title, text, id, cta }: { icon: React.ReactNode; title: string; text: string; id: string; cta?: { href: string; label: string } }) {
  return (
    <div className="card mx-auto mt-10 max-w-xl p-10 text-center">
      <div style={{ color: "#B3122E" }}>{icon}</div>
      <h1 className="hand mt-2" style={{ fontSize: 44, color: "#0B1D3A" }}>{title}</h1>
      <p className="mt-2" style={{ color: "#5B6474" }}>{text}</p>
      <Link className="btn btn-p mt-6" href={cta?.href ?? `/familles/${id}`}>{cta?.label ?? "Retour à la famille"}</Link>
    </div>
  );
}
