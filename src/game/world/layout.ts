import type { Interactable, Interaction } from "../engine/GameState";
import type { Box } from "../engine/CollisionManager";
import type { Zone } from "../engine/PortalManager";
import type { WorldData } from "./types";

/*
 * Plan du village : chaque bâtiment correspond à une étape du sujet du hackathon.
 *  - Maison du Père Noël : créer / rejoindre une famille, administration globale
 *  - Chalet de la famille : membres, invitations, pré-contrôle et tirage (admin), profil (goûts + refus)
 *  - Atelier des lutins : écrire l'énigme (6 types)
 *  - Salle d'escape : résoudre l'énigme de son père Noël mystère
 *  - La Poste : découvrir à qui l'on offre + idées cadeaux
 *  - Grand sapin : une boule par membre, allumée quand son énigme est résolue
 * Les interfaces ouvertes sont les vraies pages Next.js (server components + server actions) : l'anti-triche
 * reste entièrement côté serveur.
 */

export const CELL = 3; // une case de cabane Kenney = 3 m
export const WALL = 0.15 * CELL; // demi-épaisseur des murs
export const DOOR_HALF = 0.3 * CELL; // demi-largeur de l'ouverture de porte

export type BuildingId = "maison" | "famille" | "atelier" | "escape" | "poste";

export type BuildingDef = {
  id: BuildingId;
  name: string;
  sub: string;
  pos: [number, number];
  rot: 0 | 1 | 2 | 3; // quarts de tour : la porte (face +z locale) regarde la place
  depth: number; // en cases (largeur = 2 cases)
  sign: string;
};

export const BUILDINGS: BuildingDef[] = [
  { id: "maison", name: "Maison du Père Noël", sub: "Créer ou rejoindre une famille", pos: [0, -22], rot: 0, depth: 4, sign: "Maison du Père Noël" },
  { id: "famille", name: "Chalet de la famille", sub: "Membres, invitations, tirage et profil", pos: [-21, -2], rot: 1, depth: 3, sign: "Chalet de la famille" },
  { id: "atelier", name: "Atelier des lutins", sub: "Fabrique ton énigme", pos: [21, -2], rot: 3, depth: 3, sign: "Atelier des lutins" },
  { id: "escape", name: "Salle d’escape", sub: "Résous l’énigme de ton père Noël mystère", pos: [-14, 21], rot: 2, depth: 3, sign: "Salle d’escape" },
  { id: "poste", name: "La Poste", sub: "Découvre à qui tu offres", pos: [14, 21], rot: 2, depth: 3, sign: "La Poste" },
];

export const SPAWN = { x: 0, z: 13, yaw: 0 };
export const TREE_R = 2.4;

/** Local (repère du bâtiment) → monde */
export function toWorld(b: BuildingDef, lx: number, lz: number): [number, number] {
  const a = (b.rot * Math.PI) / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
  return [b.pos[0] + lx * c + lz * s, b.pos[1] - lx * s + lz * c];
}

function boxToWorld(b: BuildingDef, x0: number, x1: number, z0: number, z1: number): Box {
  const p = [toWorld(b, x0, z0), toWorld(b, x1, z1)];
  return { minX: Math.min(p[0][0], p[1][0]), maxX: Math.max(p[0][0], p[1][0]), minZ: Math.min(p[0][1], p[1][1]), maxZ: Math.max(p[0][1], p[1][1]) };
}

export function halfDepth(b: BuildingDef) { return (b.depth * CELL) / 2; }

/** Murs (avec l'ouverture de la porte dans la case avant droite) */
export function buildingColliders(b: BuildingDef): Box[] {
  const W = CELL, D = halfDepth(b), t = WALL, door = CELL / 2;
  return [
    boxToWorld(b, -W - t, W + t, -D - t, -D + t), // fond
    boxToWorld(b, -W - t, -W + t, -D - t, D + t), // gauche
    boxToWorld(b, W - t, W + t, -D - t, D + t), // droite
    boxToWorld(b, -W - t, door - DOOR_HALF, D - t, D + t), // façade, à gauche de la porte
    boxToWorld(b, door + DOOR_HALF, W + t, D - t, D + t), // façade, à droite de la porte
  ];
}

export function buildingZone(b: BuildingDef): Zone {
  const D = halfDepth(b);
  return { id: b.id, name: b.name, sub: b.sub, ...boxToWorld(b, -CELL, CELL, -D, D) };
}

/** Point devant la porte (pour la minimap et les chemins) */
export function doorstep(b: BuildingDef, out = 2.5): [number, number] { return toWorld(b, CELL / 2, halfDepth(b) + out); }

/* ---------- Postes interactifs (positions locales) ---------- */

export const STATIONS = {
  registre: { b: "maison", at: [-1.3, -4.6] },
  ordinateur: { b: "maison", at: [1.4, -4.6] },
  admin: { b: "maison", at: [-2.2, -0.5] },
  majordome: { b: "maison", at: [1.6, 2.6] },
  bureau: { b: "famille", at: [0, -3.2] },
  profil: { b: "famille", at: [-2.1, 1.2] },
  etabli: { b: "atelier", at: [0, -3.0] },
  lutin: { b: "atelier", at: [-1.9, 0.6] },
  radio: { b: "atelier", at: [2.3, 1.0] },
  terminal: { b: "escape", at: [0, -3.2] },
  guichet: { b: "poste", at: [0, -3.0] },
} as const satisfies Record<string, { b: BuildingId; at: [number, number] }>;
export type StationId = keyof typeof STATIONS;

export const building = (id: BuildingId) => BUILDINGS.find((b) => b.id === id)!;
export const stationWorld = (id: StationId) => toWorld(building(STATIONS[id].b), STATIONS[id].at[0], STATIONS[id].at[1]);

/** Lampadaires : un de chaque côté du chemin menant à chaque bâtiment */
export const LANTERNS: [number, number][] = BUILDINGS.flatMap((b) => {
  const d = doorstep(b, 1.2), ang = Math.atan2(d[1], d[0]);
  const m: [number, number] = [(d[0] + Math.cos(ang) * 7.8) / 2, (d[1] + Math.sin(ang) * 7.8) / 2];
  const nx = -Math.sin(ang) * 1.5, nz = Math.cos(ang) * 1.5;
  return [[m[0] + nx, m[1] + nz], [m[0] - nx, m[1] - nz]] as [number, number][];
});

/** Éléments extérieurs */
export const OUTDOOR = {
  sapin: [0, 0] as [number, number],
  panneau: [3, 9.5] as [number, number],
  guide: [-2.8, 9.8] as [number, number],
  bonhomme: [9, 7] as [number, number],
  renne: [18.6, 11.6] as [number, number],
};

const noFamily: Interaction = {
  kind: "dialog", title: "Pas encore de famille",
  lines: ["Pour utiliser ce lieu, il faut d’abord appartenir à une famille.", "Va à la Maison du Père Noël, au nord, et ouvre le registre pour en créer une ou rejoindre celle de tes proches."],
};

/** Liste des objets interactifs, selon l'état réel de l'utilisateur */
export function buildInteractables(w: WorldData): Interactable[] {
  const f = w.family;
  const fam = (path: string, title: string): Interaction => (f ? { kind: "ui", title, url: `/familles/${f.id}${path}` } : noFamily);
  const at = (id: StationId, y = 1): [number, number, number] => { const [x, z] = stationWorld(id); return [x, y, z]; };
  const list: Interactable[] = [
    { id: "registre", label: "Ouvrir le registre des familles", position: at("registre"), radius: 2.6, action: { kind: "ui", title: "Registre — créer une famille", url: "/familles/nouvelle" } },
    { id: "ordinateur", label: "Consulter mes familles", position: at("ordinateur"), radius: 2.6, action: { kind: "ui", title: "Mes familles", url: "/familles" } },
    {
      id: "admin", label: w.user.isAdmin ? "Console d’administration" : "Console d’administration (verrouillée)", position: at("admin"), radius: 2.4,
      action: w.user.isAdmin ? { kind: "ui", title: "Administration du village", url: "/admin" }
        : { kind: "dialog", title: "Accès réservé", lines: ["Cette console est réservée aux lutins en chef (administrateurs du site).", "Ils y gèrent toutes les familles et peuvent lancer la purge des événements passés."] },
    },
    {
      id: "majordome", label: "Parler au casse-noisette", position: at("majordome", 1), radius: 2.4,
      action: { kind: "dialog", title: "Le casse-noisette majordome", lines: [
        "Bienvenue chez le Père Noël ! Ici commence toute aventure de Secret Santa.",
        "Le registre, sur le bureau de gauche, permet de créer une famille pour un événement à une date précise. Tu en deviens l’administrateur.",
        "L’ordinateur, à droite, liste tes familles et permet d’en rejoindre une avec un code d’invitation.",
        "Une fois l’événement passé, la famille disparaît automatiquement du registre. Magie de Noël !",
      ] },
    },
    { id: "bureau", label: f?.isFamilyAdmin ? "Bureau de la famille (membres, invitations, tirage)" : "Bureau de la famille", position: at("bureau"), radius: 2.6, action: fam("", f ? `Famille ${f.name}` : "") },
    { id: "profil", label: "Mon profil : goûts et refus", position: at("profil"), radius: 2.4, action: fam("/profil", "Mon profil dans la famille") },
    { id: "etabli", label: f?.riddleWritten ? "Retoucher mon énigme" : "Fabriquer mon énigme", position: at("etabli"), radius: 2.6, action: fam("/enigme", "Atelier — mon énigme") },
    {
      id: "lutin", label: "Parler au lutin", position: at("lutin", 0.8), radius: 2.2,
      action: { kind: "dialog", title: "Le lutin de l’atelier", lines: [
        "Psst ! Ton destinataire devra résoudre ton énigme pour que tu découvres son nom.",
        "Tu peux choisir entre six modèles : question, QCM, anagramme, code César, rébus en emojis ou cadenas à 4 chiffres.",
        "Ajoute deux indices : ils se débloquent après 2 puis 4 essais ratés.",
        "La solution est scellée côté serveur, personne ne peut la lire, même en fouillant la page !",
      ] },
    },
    { id: "terminal", label: "Résoudre l’énigme de mon père Noël", position: at("terminal"), radius: 2.6, action: fam("/resoudre", "Salle d’escape") },
    { id: "guichet", label: "Retirer mon courrier (révélation)", position: at("guichet"), radius: 2.6, action: fam("/revelation", "La Poste — révélation") },
    {
      id: "sapin", label: "Allumer le grand sapin", labelOn: "Éteindre le grand sapin", position: [0, 1, 0], radius: 5.2,
      action: { kind: "toggle", key: "sapin",
        on: f ? `Le sapin s’illumine ! ${f.lit} boule${f.lit > 1 ? "s" : ""} d’or sur ${f.members} : une par énigme résolue dans « ${f.name} ».` : "Le sapin s’illumine !",
        off: "Le sapin se repose." },
    },
    {
      id: "train", label: "Faire siffler le petit train", position: [0, 0.5, 4.4], radius: 1.9,
      action: { kind: "fx", key: "train", toast: "Tchou tchou ! Le petit train du Père Noël salue le village." },
    },
    {
      id: "renne", label: "Caresser le renne", position: [OUTDOOR.renne[0], 1, OUTDOOR.renne[1]], radius: 2.4,
      action: { kind: "fx", key: "renne", toast: "Le renne remue la queue. Il attend la nuit du réveillon avec impatience !" },
    },
    {
      id: "radio", label: "Allumer la radio", labelOn: "Éteindre la radio", position: at("radio"), radius: 2.2,
      action: { kind: "toggle", key: "radio", on: "La radio joue « Vive le vent » : les lutins travaillent en rythme.", off: "Silence dans l’atelier." },
    },
    ...LANTERNS.map(([x, z], i): Interactable => ({
      id: `lampe-${i}`, label: "Allumer le lampadaire", labelOn: "Éteindre le lampadaire", position: [x, 1.2, z], radius: 2.2,
      action: { kind: "toggle", key: `lampe-${i}`, on: "Le lampadaire éclaire le chemin.", off: "Lampadaire éteint." },
    })),
    { id: "panneau", label: "Panneau du village : changer de famille", position: [OUTDOOR.panneau[0], 1, OUTDOOR.panneau[1]], radius: 2.4, action: { kind: "info", title: "families", text: "" } },
    {
      id: "guide", label: "Parler au lutin guide", position: [OUTDOOR.guide[0], 1, OUTDOOR.guide[1]], radius: 2.4,
      action: { kind: "dialog", title: "Le lutin guide", lines: [
        `Bienvenue au village, ${w.user.name} ! Déplace-toi avec ZQSD (ou WASD), regarde avec la souris, et appuie sur E près des objets.`,
        "Au nord, la Maison du Père Noël : on y crée et on y rejoint les familles.",
        "À l’ouest, le Chalet de la famille : membres, invitations, refus, goûts et tirage au sort. À l’est, l’Atelier des lutins pour écrire ton énigme.",
        "Au sud, la Salle d’escape pour résoudre l’énigme de ton père Noël mystère, et La Poste pour découvrir à qui tu offres.",
        "Ta mission du moment s’affiche en haut à gauche et la carte en bas à droite. Échap ouvre le menu.",
      ] },
    },
    {
      id: "bonhomme", label: "Saluer le bonhomme de neige", position: [OUTDOOR.bonhomme[0], 1, OUTDOOR.bonhomme[1]], radius: 2.4,
      action: { kind: "dialog", title: "Le bonhomme de neige", lines: ["Ho ho ho… enfin, je veux dire : brrr.", "Un conseil de vieux flocon : tape ↑ ↑ ↓ ↓ ← → ← → B A n’importe où dans le village, et lève les yeux au ciel."] },
    },
  ];
  return list;
}

/** La mission du moment, dans l'ordre du sujet */
export function objectives(w: WorldData) {
  const f = w.family;
  return [
    { id: "famille", label: "Créer ou rejoindre une famille", where: "maison" as BuildingId, done: !!f },
    { id: "profil", label: "Compléter mon profil (goûts, refus)", where: "famille" as BuildingId, done: !!f?.profileDone },
    { id: "enigme", label: "Fabriquer mon énigme", where: "atelier" as BuildingId, done: !!f?.riddleWritten },
    { id: "tirage", label: f?.isFamilyAdmin ? "Lancer le tirage au sort" : "Attendre le tirage au sort", where: "famille" as BuildingId, done: !!f?.drawn },
    { id: "resoudre", label: "Résoudre l’énigme de mon père Noël", where: "escape" as BuildingId, done: f?.escape === "solved" },
    { id: "revelation", label: "Découvrir à qui j’offre", where: "poste" as BuildingId, done: !!f?.revealed },
  ];
}
