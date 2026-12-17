import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { countdown } from "@/lib/format";
import { isRevealed } from "@/lib/riddle";
import GameLoader from "@/game/GameLoader";
import type { WorldData, EscapeState } from "@/game/world/types";

export const metadata: Metadata = { title: "Le village — Super Secret Santa" };

/**
 * Le village 3D. Le serveur ne transmet au navigateur que des états (booléens, compteurs) :
 * ni solution d'énigme, ni identité du destinataire. Les vraies données restent dans les pages ouvertes
 * par les bornes, qui appliquent les mêmes contrôles côté serveur.
 */
export default async function VillagePage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const user = await requireUser("/village");
  const families = await db.family.findMany({
    where: { members: { some: { userId: user.id } } },
    orderBy: { eventDate: "asc" },
    include: { _count: { select: { members: true } }, riddles: { select: { solvedAt: true } } },
  });
  const fam = families.find((x) => x.id === f) ?? families[0] ?? null;

  let family: WorldData["family"] = null;
  if (fam) {
    const me = await db.membership.findFirst({ where: { familyId: fam.id, userId: user.id }, select: { profileDone: true } });
    const mine = await db.riddle.findUnique({ where: { familyId_authorId: { familyId: fam.id, authorId: user.id } }, select: { solvedAt: true, failedTries: true } });
    let escape: EscapeState = "locked";
    let revealed = false;
    if (fam.drawnAt) {
      const asRecipient = await db.assignment.findUnique({ where: { familyId_recipientId: { familyId: fam.id, recipientId: user.id } }, select: { santaId: true } });
      const theirs = asRecipient ? await db.riddle.findUnique({ where: { familyId_authorId: { familyId: fam.id, authorId: asRecipient.santaId } }, select: { solvedAt: true } }) : null;
      escape = !theirs ? "waiting" : theirs.solvedAt ? "solved" : "todo";
      const asSanta = await db.assignment.findUnique({ where: { familyId_santaId: { familyId: fam.id, santaId: user.id } }, select: { id: true } });
      revealed = !!asSanta && isRevealed(mine, fam.eventDate);
    }
    family = {
      id: fam.id,
      name: fam.name,
      countdown: countdown(fam.eventDate),
      drawn: !!fam.drawnAt,
      isFamilyAdmin: fam.adminId === user.id,
      members: fam._count.members,
      lit: fam.riddles.filter((r) => r.solvedAt).length,
      profileDone: !!me?.profileDone,
      riddleWritten: !!mine,
      escape,
      revealed,
    };
  }

  const data: WorldData = {
    user: { name: user.name, isAdmin: user.isAdmin },
    families: families.map((x) => ({ id: x.id, name: x.name })),
    family,
  };
  return <GameLoader data={data} />;
}
