import { Plus, TreePine, Check } from "lucide-react";
import Link from "next/link";
import Header from "@/components/Header";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { countdown, fmtShort, initials, avatarColor, isSoon } from "@/lib/format";
import JoinCode from "./JoinCode";

export default async function FamillesPage() {
  const user = await requireUser("/familles");
  const families = await db.family.findMany({
    where: { members: { some: { userId: user.id } } },
    include: {
      members: { include: { user: { select: { id: true, name: true } } }, orderBy: { joinedAt: "asc" } },
      admin: { select: { name: true } },
      riddles: { select: { solvedAt: true, authorId: true } },
    },
    orderBy: { eventDate: "asc" },
  });

  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="familles" />
      <main className="mx-auto px-4 pb-20 pt-12 sm:px-8" style={{ maxWidth: 1200 }}>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p style={{ fontSize: 15, color: "#5B6474" }}>Bonjour {user.name}</p>
            <h1 className="hand mt-1" style={{ fontSize: 56, lineHeight: 1, color: "#0B1D3A" }}>Mes familles</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <JoinCode />
            <Link className="btn btn-p" href="/familles/nouvelle"><Plus className="i" aria-hidden="true" />Créer une famille</Link>
          </div>
        </div>

        {families.length === 0 ? (
          <div className="card mt-10 flex flex-col items-center gap-4 p-12 text-center">
            <TreePine size={48} strokeWidth={1.5} style={{ color: "#0F5132" }} aria-hidden="true" />
            <h2 style={{ fontSize: 22, fontWeight: 600 }}>Pas encore de famille</h2>
            <p style={{ color: "#5B6474" }}>Crée la tienne et invite tes proches, ou rejoins-en une avec un code.</p>
            <Link className="btn btn-p" href="/familles/nouvelle">Créer une famille</Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
            {families.map((f) => {
              const n = f.members.length;
              const solved = f.riddles.filter((r) => r.solvedAt).length;
              const complete = f.members.filter((m) => m.profileDone).length;
              const me = f.members.find((m) => m.userId === user.id)!;
              const isAdmin = f.adminId === user.id;
              const pct = f.drawnAt ? (solved / n) * 100 : (complete / n) * 100;
              const soon = isSoon(f.eventDate);
              const cta = f.drawnAt
                ? { href: `/familles/${f.id}/resoudre`, label: "Résoudre mon énigme", cls: "btn btn-p" }
                : !me.profileDone
                ? { href: `/familles/${f.id}/profil`, label: "Compléter mon profil →", cls: "btn btn-g" }
                : { href: `/familles/${f.id}`, label: "Voir la famille →", cls: "btn btn-g" };
              return (
                <article key={f.id} className="fcard">
                  <div className="kraft relative px-5 py-4" style={{ height: 84 }}>
                    <span aria-hidden="true" className="absolute inset-y-0" style={{ right: 52, width: 14, background: f.drawnAt ? "#B3122E" : "#0F5132" }} />
                    {f.drawnAt ? (
                      <span className="pill relative" style={{ background: "#0F5132", color: "#FFF8E7" }}><Check size={14} aria-hidden="true" />Tirage fait</span>
                    ) : (
                      <span className="pill relative" style={{ background: "#FFF8E7", color: "#6B4A00" }}>
                        <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#D4A017" }} />Ouverte
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <div>
                      <h2 style={{ fontSize: 20, fontWeight: 600 }}><Link href={`/familles/${f.id}`} className="flink">{f.name}</Link></h2>
                      <p className="mt-1" style={{ fontSize: 14, color: "#5B6474" }}>
                        {n} membre{n > 1 ? "s" : ""} · Budget {f.budget} € · {isAdmin ? "Tu es admin" : `Administrée par ${f.admin.name}`}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-2.5">
                      <p style={{ fontSize: 30, fontWeight: 700, color: soon ? "#B3122E" : "#0B1D3A", fontVariantNumeric: "tabular-nums" }}>{countdown(f.eventDate)}</p>
                      <p style={{ fontSize: 14, color: "#5B6474" }}>avant le {fmtShort(f.eventDate)}</p>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex">
                        {f.members.slice(0, 4).map((m) => (
                          <span key={m.id} className="av sm" style={{ background: avatarColor(m.userId) }} title={m.user.name}>{initials(m.user.name)}</span>
                        ))}
                        {n > 4 && <span className="av sm" style={{ background: "#F0E2C3", color: "#1B2433" }}>+{n - 4}</span>}
                      </div>
                      <p style={{ fontSize: 13, color: "#5B6474" }}>{f.drawnAt ? `${solved} / ${n} énigmes résolues` : `${complete} / ${n} profils complets`}</p>
                    </div>
                    <div style={{ height: 6, borderRadius: 3, background: "#F0E2C3", overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: f.drawnAt ? "#0F5132" : "#D4A017" }} />
                    </div>
                    <Link className={cta.cls} href={cta.href} style={{ marginTop: "auto" }}>{cta.label}</Link>
                  </div>
                </article>
              );
            })}
            <Link href="/familles/nouvelle" className="newcard">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full" style={{ background: "#FFF8E7", border: "1px solid #D3C3A0", fontSize: 22 }}><Plus aria-hidden="true" /></span>
              <span style={{ fontSize: 17, fontWeight: 600 }}>Nouvelle famille</span>
              <span style={{ fontSize: 14, color: "#5B6474", maxWidth: 240, textAlign: "center", lineHeight: 1.5 }}>Amis, collègues, voisins : un tirage pour chaque cercle.</span>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
