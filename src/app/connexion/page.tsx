import { Gift } from "lucide-react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { GiftLogo } from "@/components/Logo";
import AuthForm from "./AuthForm";

export default async function ConnexionPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { next, mode } = await searchParams;
  if (await currentUser()) redirect(next || "/familles");
  // Invitation : afficher le nom de la famille si on vient d'un lien /rejoindre/CODE
  const code = next?.match(/^\/rejoindre\/([A-Z0-9]+)/i)?.[1];
  const fam = code ? await db.family.findUnique({ where: { inviteCode: code.toUpperCase() }, include: { admin: { select: { name: true } } } }) : null;

  return (
    <div className="grid min-h-screen lg:grid-cols-2" style={{ background: "#FFF8E7" }}>
      <section className="relative hidden overflow-hidden lg:flex flex-col justify-between p-12" style={{ background: "#0B1D3A", color: "#FFF8E7" }}>
        <div className="snow" aria-hidden="true" />
        <Link href="/" className="relative flex items-center gap-2.5" style={{ color: "#FFF8E7", textDecoration: "none" }}>
          <GiftLogo size={32} /><span className="hand" style={{ fontSize: 30 }}>Super Secret Santa</span>
        </Link>
        <div className="relative">
          <div className="kraft relative mx-auto w-72 rotate-[-4deg] rounded-xl p-6 shadow-2xl" style={{ color: "#2B1D0E" }}>
            <span className="absolute inset-y-0 right-12 w-3" style={{ background: "#B3122E" }} />
            <p className="hand" style={{ fontSize: 22 }}>À ouvrir le 24 décembre</p>
            <p className="mt-3" style={{ fontSize: 15 }}>De : ???<br />Pour : toi</p>
          </div>
          <h1 className="hand mt-12" style={{ fontSize: 56, lineHeight: 1 }}>Qui sera ton père Noël ?</h1>
          <p className="mt-4 max-w-md" style={{ fontSize: 17, lineHeight: 1.55, color: "#C9D3E3" }}>
            Le tirage désigne qui offre à qui. Chaque père Noël cache son nom derrière une énigme : à toi de la résoudre pour lever le mystère.
          </p>
        </div>
        <p className="relative" style={{ fontSize: 14, color: "#AFBBD0" }}>Gratuit · Sans publicité · Tes données restent dans ta famille</p>
      </section>
      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden" style={{ color: "#0B1D3A", textDecoration: "none" }}>
            <GiftLogo /><span className="hand" style={{ fontSize: 28 }}>Super Secret Santa</span>
          </Link>
          {fam && (
            <p className="mb-6 rounded-xl p-4" style={{ background: "#FBF0CF", fontSize: 15 }}>
              <Gift size={18} style={{ display: "inline", verticalAlign: "-3px", marginRight: 6, color: "#B3122E" }} aria-hidden="true" />{fam.admin.name} t’a invité·e dans la <b>{fam.name}</b>. Crée ton compte pour la rejoindre.
            </p>
          )}
          <AuthForm next={next} initialMode={fam || mode === "inscription" ? "register" : "login"} />
        </div>
      </section>
    </div>
  );
}
