import { Eraser, Trash2 } from "lucide-react";
import { InterestIcon } from "@/components/InterestIcon";
import { redirect } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteFamily } from "@/app/actions/family";
import { purgeNow } from "@/app/actions/admin";
import { INTERESTS } from "@/lib/interests";
import { fmtShort } from "@/lib/format";

export default async function AdminPage() {
  const user = await requireUser("/admin");
  if (!user.isAdmin) redirect("/familles");
  const [families, users, solved, memberships] = await Promise.all([
    db.family.findMany({ include: { admin: { select: { name: true, email: true } }, _count: { select: { members: true, riddles: true } } }, orderBy: { eventDate: "asc" } }),
    db.user.count(),
    db.riddle.count({ where: { solvedAt: { not: null } } }),
    db.membership.findMany({ select: { interests: true } }),
  ]);
  const total = memberships.length || 1;
  const stats = INTERESTS.map((i) => ({ ...i, n: memberships.filter((m) => m.interests.includes(i.key)).length })).sort((a, b) => b.n - a.n);

  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="admin" />
      <main className="mx-auto px-4 pb-20 pt-10 sm:px-8" style={{ maxWidth: 1200 }}>
        <p style={{ fontSize: 15, color: "#5B6474" }}>Administration globale</p>
        <h1 className="hand" style={{ fontSize: 56, lineHeight: 1, color: "#0B1D3A" }}>L’atelier du père Noël</h1>
        <p className="mt-2" style={{ color: "#5B6474" }}>{families.length} familles · {users} utilisateurs · {solved} énigmes résolues cette saison</p>

        <section className="card mt-8 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>Familles</h2>
            <form action={purgeNow}><button className="btn btn-g" style={{ fontSize: 14 }}><Eraser size={16} aria-hidden="true" />Purger les familles expirées</button></form>
          </div>
          <table className="t w-full">
            <thead><tr><th>Famille</th><th>Admin</th><th>Membres</th><th>Échange</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {families.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "#5B6474" }}>Aucune famille pour l’instant.</td></tr>}
              {families.map((f) => (
                <tr key={f.id} className="row">
                  <td><b>{f.name}</b><br /><small style={{ color: "#5B6474" }}>Créée le {f.createdAt.toLocaleDateString("fr-FR")}</small></td>
                  <td>{f.admin.name}<br /><small style={{ color: "#5B6474" }}>{f.admin.email}</small></td>
                  <td>{f._count.members}</td>
                  <td>{fmtShort(f.eventDate)}</td>
                  <td>{f.drawnAt ? <span className="pill" style={{ background: "#E3EFE7", color: "#0F5132" }}>Tirage fait · {f._count.riddles} énigmes</span> : <span className="pill" style={{ background: "#FBF0CF", color: "#6B4A00" }}>Ouverte</span>}</td>
                  <td><form action={deleteFamily.bind(null, f.id)}><button className="ibtn del" aria-label={`Supprimer ${f.name}`} title="Supprimer"><Trash2 size={18} /></button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card mt-8 p-6">
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Intérêts les plus choisis</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {stats.map((s) => (
              <li key={s.key} className="flex items-center gap-3">
                <span className="flex items-center gap-2" style={{ width: 170 }}><InterestIcon k={s.key} />{s.label}</span>
                <div className="flex-1" style={{ height: 8, borderRadius: 4, background: "#F0E2C3", overflow: "hidden" }}>
                  <div className="bar" style={{ width: `${(s.n / total) * 100}%`, height: "100%", background: "#0F5132" }} />
                </div>
                <span style={{ width: 48, textAlign: "right", fontSize: 14, color: "#5B6474" }}>{Math.round((s.n / total) * 100)} %</span>
              </li>
            ))}
          </ul>
        </section>
        <p className="mt-6"><Link href="/familles">← Retour</Link></p>
      </main>
    </div>
  );
}
