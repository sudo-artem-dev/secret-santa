import { LayoutList, Clock, Footprints } from "lucide-react";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { countdown } from "@/lib/format";
import { GiftLogo } from "@/components/Logo";
import { logout } from "@/app/actions/auth";
import Village from "@/components/Village";
import VillageView from "@/components/village3d/VillageView";

export default async function Home({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const user = await currentUser();
  const families = user
    ? await db.family.findMany({ where: { members: { some: { userId: user.id } } }, orderBy: { eventDate: "asc" }, include: { _count: { select: { members: true } }, riddles: { select: { solvedAt: true } } } })
    : [];
  const fam = families.find((x) => x.id === f) ?? families[0] ?? null;

  // État "salle d'escape" pour moi : y a-t-il une énigme à résoudre ?
  let escape = { sub: "Connecte-toi pour jouer", hot: false };
  let poste = { sub: "Écrire mon énigme" };
  if (user && fam) {
    const a = fam.drawnAt ? await db.assignment.findUnique({ where: { familyId_recipientId: { familyId: fam.id, recipientId: user.id } } }) : null;
    const r = a ? await db.riddle.findUnique({ where: { familyId_authorId: { familyId: fam.id, authorId: a.santaId } }, select: { solvedAt: true } }) : null;
    escape = !fam.drawnAt ? { sub: "Ouvre après le tirage", hot: false } : !r ? { sub: "Énigme en route…", hot: false } : r.solvedAt ? { sub: "Énigme résolue", hot: false } : { sub: "Une énigme t’attend", hot: true };
    const mine = await db.riddle.findUnique({ where: { familyId_authorId: { familyId: fam.id, authorId: user.id } }, select: { id: true } });
    poste = { sub: mine ? "Énigme postée" : "Écrire mon énigme" };
  } else if (user) {
    escape = { sub: "Rejoins une famille", hot: false };
  }
  const lit = fam ? fam.riddles.filter((r) => r.solvedAt).length : 0;
  const base = fam ? `/familles/${fam.id}` : user ? "/familles" : "/connexion";
  const spots = {
    maison: { href: user ? "/familles" : "/connexion", title: "Ma maison", sub: user ? "Mes familles" : "Se connecter" },
    sapin: { href: base, title: "Le grand sapin", sub: fam ? `${lit} / ${fam._count.members} boules allumées` : "Le grand sapin" },
    escape: { href: fam ? `${base}/resoudre` : base, title: "La salle d’escape", sub: escape.sub, hot: escape.hot },
    poste: { href: fam ? `${base}/enigme` : base, title: "La poste", sub: poste.sub },
  };

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: "#0B1D3A", color: "#FFF8E7" }}>
      <div className="snow" aria-hidden="true" />
      <header className="relative mx-auto flex flex-wrap items-center gap-4 px-4 sm:px-8" style={{ maxWidth: 1200, minHeight: 76 }}>
        <Link href="/" className="mr-auto flex items-center gap-2.5" style={{ textDecoration: "none", color: "#FFF8E7" }}>
          <GiftLogo size={32} /><span className="hand" style={{ fontSize: 30, lineHeight: 1 }}>Super Secret Santa</span>
        </Link>
        {user && <Link className="btn btn-o" href="/village"><Footprints className="i" aria-hidden="true" />Entrer dans le village 3D</Link>}
        <Link className="btn btn-n" href={user ? "/familles" : "/connexion"}><LayoutList className="i" aria-hidden="true" />Mode classique</Link>
        {user ? (
          <form action={logout}><button className="btn btn-n">Déconnexion</button></form>
        ) : (
          <Link className="btn btn-o" href="/connexion">Se connecter</Link>
        )}
      </header>
      <main className="relative mx-auto px-4 pb-12 pt-6 sm:px-8" style={{ maxWidth: 1200 }}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div style={{ maxWidth: 620 }}>
            {fam && (
              <p style={{ fontSize: 13, fontWeight: 600, letterSpacing: 1.4, textTransform: "uppercase", color: "#D4A017" }}>
                {fam.name} · {fam.drawnAt ? "tirage effectué" : "avant le tirage"}
              </p>
            )}
            <h1 className="hand mt-2" style={{ fontSize: "clamp(44px, 7vw, 64px)", lineHeight: 1 }}>{user ? `Bienvenue au village, ${user.name}` : "Bienvenue au village"}</h1>
            <p className="mt-3" style={{ fontSize: 17, lineHeight: 1.55, color: "#C9D3E3" }}>
              {user ? "Entre dans un bâtiment pour jouer. Une énigme t’attend à la salle d’escape : résous-la pour que ton père Noël mystère découvre à qui il offre."
                : "Le Secret Santa où chaque père Noël cache son identité derrière une énigme. Crée ta famille, invite tes proches, et que le meilleur détective gagne !"}
            </p>
            {families.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {families.map((x) => (
                  <Link key={x.id} href={`/?f=${x.id}`} className="pill" style={{ background: x.id === fam?.id ? "#D4A017" : "rgba(255,248,231,.12)", color: x.id === fam?.id ? "#0B1D3A" : "#FFF8E7", textDecoration: "none" }}>{x.name}</Link>
                ))}
              </div>
            )}
          </div>
          {fam && (
            <div className="flex items-center gap-3.5 rounded-xl px-5 py-3.5" style={{ border: "1px solid rgba(255,248,231,.18)" }}>
              <Clock className="i" style={{ color: "#D4A017" }} aria-hidden="true" />
              <div>
                <p style={{ fontSize: 13, color: "#AFBBD0" }}>Ouverture des cadeaux</p>
                <p style={{ fontSize: 20, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{countdown(fam.eventDate)}</p>
              </div>
            </div>
          )}
          {!user && <Link className="btn btn-o" href="/connexion?mode=inscription">Créer mon compte</Link>}
          {user && (
            <Link className="btn btn-o" href="/village" style={{ minHeight: 56, fontSize: 17, padding: "0 28px" }}>
              <Footprints className="i" aria-hidden="true" />Explorer le village à la première personne
            </Link>
          )}
        </div>
        <VillageView spots={spots} total={fam?._count.members ?? 6} lit={lit}>
          <Village spots={spots} />
        </VillageView>
      </main>
    </div>
  );
}
