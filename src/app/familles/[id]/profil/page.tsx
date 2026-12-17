import Link from "next/link";
import Header from "@/components/Header";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { getInterests } from "@/lib/interests-db";
import { initials, avatarColor } from "@/lib/format";
import ProfileForm from "./ProfileForm";

export default async function ProfilPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, family, me } = await requireMember(id);
  // On ne lit que SES propres exclusions
  const interests = await getInterests();
  const mine = await db.exclusion.findMany({ where: { familyId: id, fromUserId: user.id }, select: { toUserId: true } });
  const others = family.members.filter((m) => m.userId !== user.id).map((m) => ({ id: m.userId, name: m.user.name, ini: initials(m.user.name), color: avatarColor(m.userId) }));
  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="familles" />
      <main className="mx-auto px-4 pb-20 pt-10 sm:px-8" style={{ maxWidth: 900 }}>
        <Link href={`/familles/${id}`} style={{ fontSize: 14 }}>← {family.name}</Link>
        <h1 className="hand mt-2" style={{ fontSize: 56, lineHeight: 1, color: "#0B1D3A" }}>Mon profil</h1>
        <p className="mt-2 max-w-xl" style={{ color: "#5B6474" }}>Ton père Noël mystère verra tes intérêts après le tirage. Ils servent aussi à lui suggérer des idées cadeaux.</p>
        <ProfileForm
          familyId={id}
          locked={!!family.drawnAt}
          interests={interests.map((i) => ({ key: i.key, label: i.label }))}
          selected={me.interests}
          others={others}
          excluded={mine.map((e) => e.toUserId)}
        />
      </main>
    </div>
  );
}
