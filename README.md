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

## Œufs de Noël

- Code Konami (↑↑↓↓←→←→BA) : un traîneau traverse l’écran.
- Tape `hohoho` n’importe où.

## Tests

`npm run test:draw` : 2000 tirages aléatoires vérifiés (bijection, pas soi-même, refus respectés) + cas bloquants.
