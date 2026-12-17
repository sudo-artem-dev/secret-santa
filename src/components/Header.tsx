import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { initials, avatarColor } from "@/lib/format";
import { GiftLogo } from "./Logo";

export default async function Header({ active }: { active?: "familles" | "village" | "admin" }) {
  const user = await currentUser();
  return (
    <header style={{ background: "#FFF8E7", borderBottom: "1px solid #E6D9BD" }}>
      <div className="mx-auto flex flex-wrap items-center gap-x-7 gap-y-3 px-4 py-3 sm:px-8" style={{ maxWidth: 1200, minHeight: 72 }}>
        <Link href="/" className="flex items-center gap-2.5" style={{ textDecoration: "none", color: "#0B1D3A" }}>
          <GiftLogo />
          <span className="hand" style={{ fontSize: 28, lineHeight: 1 }}>Super Secret Santa</span>
        </Link>
        {user && (
          <nav aria-label="Navigation principale" className="flex flex-1 gap-1">
            <Link className={`nav ${active === "familles" ? "on" : ""}`} href="/familles">Mes familles</Link>
            <Link className={`nav ${active === "village" ? "on" : ""}`} href="/">Accueil</Link>
            <Link className="nav" href="/village" style={{ color: "#B3122E", fontWeight: 600 }}>Village 3D</Link>
            {user.isAdmin && <Link className={`nav ${active === "admin" ? "on" : ""}`} href="/admin">Administration</Link>}
          </nav>
        )}
        {user ? (
          <div className="flex items-center gap-2">
            <span className="av" title={user.name} style={{ background: avatarColor(user.id) }}>{initials(user.name)}</span>
            <form action={logout}><button className="btn btn-g" style={{ minHeight: 36, padding: "0 14px", fontSize: 14 }}>Déconnexion</button></form>
          </div>
        ) : (
          <Link className="btn btn-p ml-auto" href="/connexion">Se connecter</Link>
        )}
      </div>
    </header>
  );
}
