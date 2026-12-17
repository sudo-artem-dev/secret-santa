import Link from "next/link";
import Header from "@/components/Header";
import { requireUser } from "@/lib/auth";
import CreateForm from "./CreateForm";

export default async function NouvelleFamille() {
  await requireUser("/familles/nouvelle");
  return (
    <div className="min-h-screen" style={{ background: "#FFF8E7" }}>
      <Header active="familles" />
      <main className="mx-auto px-4 pb-20 pt-10 sm:px-8" style={{ maxWidth: 1200 }}>
        <Link href="/familles" style={{ fontSize: 14 }}>← Mes familles</Link>
        <h1 className="hand mt-2" style={{ fontSize: 56, lineHeight: 1, color: "#0B1D3A" }}>Créer une famille</h1>
        <p className="mt-2 max-w-xl" style={{ color: "#5B6474" }}>Tu en seras l’admin : c’est toi qui lanceras le tirage quand tout le monde sera prêt.</p>
        <CreateForm />
      </main>
    </div>
  );
}
