# 🎁 Super Secret Santa

Le tirage au sort du père Noël secret… où chaque père Noël cache son identité derrière une **énigme**.
Next.js 16 (App Router, server actions) · PostgreSQL + Prisma · Docker Compose · Tailwind · JWT en cookie httpOnly.

## Lancer en DEV (hot reload)

```bash
npm install
npm run db:up            # Postgres de dev dans Docker (port 5433)
npx prisma migrate deploy
npm run seed             # comptes de démo
npm run dev              # http://localhost:3000
```

Tout en Docker (Postgres + Next en hot reload) : `docker compose -f docker-compose.dev.yml --profile full up`

## Lancer en PROD

```bash
cp .env.production.example .env.production   # puis changer les secrets
docker compose --env-file .env.production up -d --build
```

Build optimisé, migrations appliquées automatiquement au démarrage, `SEED_DEMO=true` charge les comptes de démo.
(Le `.env.production` local est réglé sur le port **3001** pour tourner à côté du dev.)

## Comptes de démo

Mot de passe pour tous : `noel2026`. Chloé (`chloe@demo.fr`) est admin globale.
Autres : jean, anne, louis, ines, marc, sophie, alain `@demo.fr`.

- **Famille Martin** (admin Chloé) : avant le tirage. Alain est exclu par tout le monde → la pré-vérification bloque le tirage et l’explique.
- **Les cousins** : tirage fait, énigmes écrites. Le seed affiche dans la console la réponse de l’énigme que Chloé doit résoudre.

## Parcours

1. Créer une famille (date, budget) → lien / code d’invitation, invitations par e-mail.
2. Chaque membre : intérêts + personnes à qui il refuse d’offrir (privé) + son énigme (6 types : question, QCM, anagramme, code César, rébus emoji, cadenas 4 chiffres, 2 indices).
3. L’admin lance le tirage : backtracking sur ordre mélangé, refus respectés, jamais soi-même. Pré-vérification qui nomme la personne qui bloque.
4. Chacun résout l’énigme de **son** père Noël (6 essais, indices après 2 et 4 échecs).
5. Énigme résolue → le père Noël découvre à qui il offre, ses intérêts et des idées cadeaux à 5/10/20 € selon le budget. Révélation automatique à J-3 ou après 6 échecs.
6. Le lendemain de l’échange, la famille est supprimée automatiquement (tâche horaire interne + `GET /api/cron/purge` avec `Authorization: Bearer $CRON_SECRET`).

## Anti-triche

- Les réponses ne sont jamais stockées en clair : HMAC-SHA256 de la réponse normalisée (minuscules, sans accents, sans espaces/ponctuation).
- Vérification uniquement côté serveur (server action `submitAnswer`), compteur d’essais atomique en base.
- Le tirage (`Assignment`) et les refus (`Exclusion`) ne sont jamais envoyés au navigateur ; le nom du destinataire n’est chargé que quand la révélation est autorisée côté serveur.
- Les requêtes Prisma des pages utilisent des `select` explicites (jamais `solutionHash`), `lib/riddle.ts` et `lib/db.ts` sont `server-only`.

## Village 3D à la première personne (`/village`)

Bouton **« Entrer dans le village 3D »** sur l’accueil (ou lien « Village 3D » dans l’en-tête). On explore le village du Père Noël librement : **ZQSD / WASD** pour marcher, **souris** pour regarder (Pointer Lock), **Maj** pour courir, **E** pour interagir, **Échap** pour fermer une interface ou ouvrir le menu pause. Sur mobile : joystick à gauche, glisser à droite pour regarder, bouton E.

Chaque lieu correspond à une étape du sujet ; les bornes ouvrent **les vraies pages Next.js** (mêmes server actions, mêmes contrôles côté serveur) dans un écran agrandi, la souris est libérée et les déplacements suspendus, puis on reprend l’exploration en fermant :

| Lieu | Objet | Fonction du sujet |
|---|---|---|
| Maison du Père Noël (nord) | Registre | Créer une famille (on en devient admin) |
| | Ordinateur | Mes familles, rejoindre avec un code |
| | Console | Administration globale (admins) |
| Chalet de la famille (ouest) | Bureau | Membres, invitations, pré-contrôle des blocages, tirage au sort |
| | Penderie | Mon profil : goûts et refus |
| Atelier des lutins (est) | Établi | Écrire son énigme (6 modèles) |
| Salle d’escape (sud-ouest) | Terminal | Résoudre l’énigme de son père Noël mystère |
| La Poste (sud-est) | Guichet | Révélation du destinataire + idées cadeaux |
| Place | Grand sapin | Une boule allumée par énigme résolue |
| | Panneau | Changer de famille (le village s’adapte) |
| | Lutin guide, casse-noisette, lutin de l’atelier, bonhomme de neige | Explications et œuf de Noël |

Le HUD affiche la **mission du moment** (les 6 étapes du parcours, cochées selon l’état réel), une **carte** avec le prochain lieu en surbrillance, un menu pause (son, qualité, mode classique). Le serveur n’envoie au jeu que des états (booléens, compteurs) : jamais de solution ni de destinataire.

**Architecture** (`src/game/`) : `engine/` (GameState, InputManager, CameraController, PlayerController, CollisionManager, InteractionManager, PortalManager, AudioManager, QualityManager, AssetLoader), `world/` (plan du village `layout.ts`, scène `World.tsx`), `ui/` (HUD et écrans des bornes). Optimisations : modèles GLB Kenney légers partageant une seule texture, forêt / chemins / rails en InstancedMesh, intérieurs chargés à l’approche et libérés en s’éloignant, rendu suspendu quand une interface est ouverte ou l’onglet masqué, qualité adaptative (PerformanceMonitor), écran de chargement avec la progression réelle. Ambiance sonore synthétisée (Web Audio : vent, pas dans la neige, clochettes).

**Parcours de démo conseillé** (Chloé, Famille Martin) : entrer → lutin guide → Maison du Père Noël (registre) → Chalet (bureau : le pré-contrôle signale Alain que tout le monde exclut) → Atelier (énigme) → panneau → « Les cousins » → Salle d’escape → La Poste (cadeau qui s’ouvre).

## Village 3D (vue d’ensemble de l’accueil)

L’accueil affiche un village 3D (React Three Fiber) construit avec les modèles CC0 du **Holiday Kit de Kenney** : la maison, le grand sapin (une boule s’allume par énigme résolue), la salle d’escape (qui sautille quand une énigme t’attend) et la poste. Clique sur un bâtiment ou son étiquette pour y entrer. Bouton **3D / 2D** pour basculer, et repli automatique sur le village 2D si WebGL n’est pas disponible. À la révélation, le cadeau 3D s’ouvre et son couvercle s’envole. Voir `CREDITS.md`.

## Œufs de Noël

- Code Konami (↑↑↓↓←→←→BA) : un traîneau traverse l’écran.
- Tape `hohoho` n’importe où.

## Tests

`npm run test:draw` : 2000 tirages aléatoires vérifiés (bijection, pas soi-même, refus respectés) + cas bloquants.
