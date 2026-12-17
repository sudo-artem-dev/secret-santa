#!/bin/sh
set -e
echo "▶ Migrations Prisma…"
npx prisma migrate deploy
if [ "$SEED_DEMO" = "true" ]; then
  echo "▶ Données de démo…"
  npm run seed
fi
echo "▶ Démarrage de Super Secret Santa sur le port ${PORT:-3000}"
exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"
