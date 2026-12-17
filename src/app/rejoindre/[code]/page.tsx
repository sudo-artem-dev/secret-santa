import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import JoinButton from "./JoinButton";

export default async function RejoindrePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const inviteCode = code.toUpperCase();
  const user = await currentUser();
  if (!user) redirect(`/connexion?next=/rejoindre/${inviteCode}`);
  const family = await db.family.findUnique({ where: { inviteCode }, include: { admin: { select: { name: true } }, _count: { select: { members: true } }, members: { where: { userId: user.id } } } });
  if (family?.members.length) redirect(`/familles/${family.id}`);

  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header />
      <main className="mx-auto max-w-lg px-4 py-16">
        {!family || family.drawnAt ? (
          <div className="card p-10 text-center">
            <p style={{ fontSize: 56 }}>🫠</p>
            <p style={{ fontSize: 13, color: "#5B6474" }}>Erreur 410</p>
            <h1 className="hand" style={{ fontSize: 44, color: "#0B1D3A" }}>Cette invitation a fondu</h1>
            <p className="mt-2" style={{ color: "#5B6474" }}>
              {family ? `Le tirage de la ${family.name} a déjà eu lieu. Demande à ${family.admin.name} de t’ajouter pour l’an prochain.` : "Ce lien ne correspond à aucune famille (ou elle a été supprimée après l’échange)."}
            </p>
            <Link className="btn btn-p mt-6" href="/familles">Aller à mes familles</Link>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="kraft relative p-8" style={{ color: "#2B1D0E" }}>
              <span className="absolute inset-y-0 right-12 w-3" style={{ background: "#B3122E" }} />
              <p style={{ fontSize: 15 }}>{family.admin.name} t’invite dans</p>
              <h1 className="hand" style={{ fontSize: 48, lineHeight: 1.05 }}>{family.name}</h1>
            </div>
            <div className="flex flex-col gap-4 p-8">
              <p>📅 Échange le {fmtDate(family.eventDate)}<br />💶 Budget : {family.budget} € par cadeau<br />👥 {family._count.members} membre{family._count.members > 1 ? "s" : ""} déjà inscrit{family._count.members > 1 ? "s" : ""}</p>
              <JoinButton code={inviteCode} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
