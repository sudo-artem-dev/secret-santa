import { CalendarDays, Wallet, Users, Hourglass, Mail, LockKeyhole, Gift, CircleCheck, Check, Trash2, CalendarPlus } from "lucide-react";
import Link from "next/link";
import Header from "@/components/Header";
import { Tree } from "@/components/Tree";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { precheck } from "@/lib/draw";
import { fmtDate, countdown, initials, avatarColor } from "@/lib/format";
import { deleteFamily, leaveFamily, renewFamily } from "@/app/actions/family";
import { DrawPanel, InvitePanel } from "./Panels";

export default async function FamillePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; renewed?: string }> }) {
  const { id } = await params;
  const { created, renewed } = await searchParams;
  const { user, family, me, isFamilyAdmin } = await requireMember(id);
  const riddles = await db.riddle.findMany({ where: { familyId: id }, select: { authorId: true, solvedAt: true } });
  const written = new Set(riddles.map((r) => r.authorId));
  const solvedCount = riddles.filter((r) => r.solvedAt).length;
  const n = family.members.length;
  const complete = family.members.filter((m) => m.profileDone).length;
  const appUrl = process.env.APP_URL || "http://localhost:3000";

  // Pré-vérification du tirage (calculée côté serveur, on n'expose que les noms bloqués)
  let problems: string[] = [];
  if (isFamilyAdmin && !family.drawnAt) {
    const ex = new Map<string, Set<string>>();
    for (const e of await db.exclusion.findMany({ where: { familyId: id } }))
      (ex.get(e.fromUserId) ?? ex.set(e.fromUserId, new Set()).get(e.fromUserId)!).add(e.toUserId);
    const pc = precheck(family.members.map((m) => ({ id: m.userId, name: m.user.name })), ex);
    problems = pc.problems.map((p) =>
      p.kind === "nobody-gives"
        ? `Personne ne peut offrir à ${p.member.name} : les ${n - 1} autres membres l’ont exclu·e. Demande à au moins l’un d’eux de retirer son exclusion.`
        : `${p.member.name} a exclu tous les autres membres.`);
  }

  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="familles" />
      <main className="mx-auto px-4 pb-20 pt-10 sm:px-8" style={{ maxWidth: 1200 }}>
        <Link href="/familles" style={{ fontSize: 14 }}>← Mes familles</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="hand" style={{ fontSize: 56, lineHeight: 1, color: "#0B1D3A" }}>{family.name}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="pill" style={{ background: "#F0E2C3" }}><CalendarDays size={15} aria-hidden="true" />{fmtDate(family.eventDate)}</span>
              <span className="pill" style={{ background: "#F0E2C3" }}><Wallet size={15} aria-hidden="true" />Budget {family.budget} €</span>
              <span className="pill" style={{ background: "#F0E2C3" }}><Users size={15} aria-hidden="true" />{n} membre{n > 1 ? "s" : ""}</span>
              <span className="pill" style={{ background: "#FBF0CF", color: "#6B4A00" }}><Hourglass size={15} aria-hidden="true" />{countdown(family.eventDate)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {!family.drawnAt && <Link className="btn btn-g" href={`/familles/${id}/profil`}>Mon profil</Link>}
            <Link className="btn btn-g" href={`/familles/${id}/enigme`}><Mail className="i" aria-hidden="true" />{written.has(user.id) ? "Modifier mon énigme" : "Écrire mon énigme"}</Link>
            {family.drawnAt && <Link className="btn btn-p" href={`/familles/${id}/resoudre`}><LockKeyhole className="i" aria-hidden="true" />Résoudre mon énigme</Link>}
            {family.drawnAt && <Link className="btn btn-o" href={`/familles/${id}/revelation`}><Gift className="i" aria-hidden="true" />À qui j’offre ?</Link>}
          </div>
        </div>

        {renewed && (
          <p className="toast toast-ok mt-6"><CircleCheck size={18} aria-hidden="true" />Famille reconduite pour l’année prochaine ! Les membres, leurs goûts et leurs refus sont repris. Chacun écrit une nouvelle énigme, puis tu relances le tirage.</p>
        )}
        {created && (
          <p className="toast toast-ok mt-6"><CircleCheck size={18} aria-hidden="true" />Famille créée ! Partage le lien d’invitation ci-dessous, puis complète ton profil.</p>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid #E6D9BD" }}>
              <h2 style={{ fontSize: 18, fontWeight: 600 }}>Membres</h2>
              <p style={{ fontSize: 14, color: "#5B6474" }}>
                {family.drawnAt ? `${solvedCount} / ${n} énigmes résolues` : `${complete} / ${n} profils complets · ${written.size} énigme${written.size > 1 ? "s" : ""} à la poste`}
              </p>
            </div>
            <ul>
              {family.members.map((m) => (
                <li key={m.id} className="row flex flex-wrap items-center gap-3 px-6 py-3" style={{ borderBottom: "1px solid #EFE4CC" }}>
                  <span className="av" style={{ background: avatarColor(m.userId) }}>{initials(m.user.name)}</span>
                  <div className="min-w-0 flex-1">
                    <p style={{ fontWeight: 600 }}>
                      {m.user.name}
                      {m.userId === user.id && <span style={{ color: "#5B6474", fontWeight: 400 }}> · toi</span>}
                      {m.userId === family.adminId && <span className="pill ml-2" style={{ background: "#0B1D3A", color: "#FFF8E7", height: 22, fontSize: 12 }}>admin</span>}
                    </p>
                    <p style={{ fontSize: 13, color: "#5B6474" }}>A rejoint le {m.joinedAt.toLocaleDateString("fr-FR")}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="pill" style={m.profileDone ? { background: "#E3EFE7", color: "#0F5132" } : { background: "#FBF0CF", color: "#6B4A00" }}>
                      {m.profileDone ? <><Check size={14} aria-hidden="true" />Profil</> : "Profil à compléter"}
                    </span>
                    <span className="pill" style={written.has(m.userId) ? { background: "#E3EFE7", color: "#0F5132" } : { background: "#F0E2C3", color: "#5B6474" }}>
                      {written.has(m.userId) ? <><Mail size={14} aria-hidden="true" />Énigme postée</> : "Pas d’énigme"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 px-6 py-4">
              {isFamilyAdmin ? (
                <>
                  <form action={renewFamily.bind(null, id)}><button className="btn btn-g" style={{ fontSize: 14 }} title="Recrée la famille l’an prochain avec les mêmes membres, goûts et refus"><CalendarPlus size={16} aria-hidden="true" />Reconduire l’an prochain</button></form>
                  <form action={deleteFamily.bind(null, id)}><button className="btn btn-g del" style={{ fontSize: 14 }}><Trash2 size={16} aria-hidden="true" />Supprimer la famille</button></form>
                </>
              ) : !family.drawnAt ? (
                <form action={leaveFamily.bind(null, id)}><button className="btn btn-g del" style={{ fontSize: 14 }}>Quitter la famille</button></form>
              ) : null}
            </div>
          </section>

          <aside className="flex flex-col gap-6">
            {!family.drawnAt && (
              <InvitePanel familyId={id} link={`${appUrl}/rejoindre/${family.inviteCode}`} code={family.inviteCode} />
            )}
            <div className="card p-6">
              <h2 style={{ fontSize: 18, fontWeight: 600 }}>Tirage au sort</h2>
              {family.drawnAt ? (
                <p className="mt-3 flex gap-2" style={{ color: "#0F5132" }}><CircleCheck size={18} className="mt-0.5 flex-none" aria-hidden="true" /><span>Tirage effectué le {family.drawnAt.toLocaleDateString("fr-FR")}. Personne, pas même l’admin, ne voit qui offre à qui.</span></p>
              ) : isFamilyAdmin ? (
                <DrawPanel familyId={id} members={n} complete={complete} problems={problems} />
              ) : (
                <p className="mt-3" style={{ color: "#5B6474" }}>L’admin ({family.admin.name}) lancera le tirage quand tout le monde sera prêt. En attendant, complète ton profil et écris ton énigme !</p>
              )}
            </div>
            <div className="card p-6 text-center">
              <h2 style={{ fontSize: 18, fontWeight: 600 }}>Le grand sapin</h2>
              <div className="mt-4"><Tree total={n} lit={solvedCount} /></div>
              <p className="mt-3" style={{ fontSize: 14, color: "#5B6474" }}>
                {solvedCount} boule{solvedCount > 1 ? "s" : ""} allumée{solvedCount > 1 ? "s" : ""} sur {n}. Chaque énigme résolue allume une boule.
              </p>
            </div>
            {!me.profileDone && !family.drawnAt && (
              <Link href={`/familles/${id}/profil`} className="btn btn-p">Compléter mon profil</Link>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
