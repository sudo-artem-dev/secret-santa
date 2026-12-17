import { House, TreePine, LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";

type Spot = { href: string; sub: string; hot?: boolean };

/** Village 2D (SVG de la maquette) avec les 4 bâtiments cliquables. */
export default function Village({ spots }: { spots: { maison: Spot; sapin: Spot; escape: Spot; poste: Spot } }) {
  const items = [
    { k: "maison", title: "Ma maison", icon: House, pos: { left: "25%", top: "73%" }, ...spots.maison },
    { k: "sapin", title: "Le grand sapin", icon: TreePine, pos: { left: "50%", top: "8%" }, ...spots.sapin },
    { k: "escape", title: "La salle d’escape", icon: LockKeyhole, pos: { left: "76%", top: "75%" }, ...spots.escape },
    { k: "poste", title: "La poste", icon: Mail, pos: { left: "52%", top: "92%" }, ...spots.poste },
  ];
  return (
    <div className="relative mt-8 w-full" style={{ aspectRatio: "1200 / 700" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/village.svg" alt="Village de Noël enneigé avec la maison, le grand sapin, la salle d’escape et la poste" className="absolute inset-0 h-full w-full" />
      {items.map((s) => (
        <Link key={s.k} href={s.href} className={`spot ${s.hot ? "spot-hot" : ""}`} style={s.pos}>
          <s.icon className="i" aria-hidden="true" />
          <span><b>{s.title}</b><small>{s.sub}</small></span>
        </Link>
      ))}
    </div>
  );
}
