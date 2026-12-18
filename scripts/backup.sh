#!/usr/bin/env bash
# Dumps the database, proves that the dump can be restored, and encrypts it.
# Runs on GitHub Actions, needs docker and age.
#
#   DATABASE_URL=postgresql://... RECIPIENT=age1... scripts/backup.sh FILE
#
# RECIPIENT is a public key. The private key is never on GitHub, so nobody can
# open a backup there, although the repository and its artifacts are public.
set -euo pipefail

output=$1
image=postgres:18 # the version of the Neon project
work=$(mktemp -d)
check=backup-check-$$

cleanup() {
  docker rm --force "$check" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

# The address goes in as a variable, because arguments show up in process lists.
docker run --rm --network host --env DATABASE_URL "$image" \
  sh -c 'exec pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL"' \
  >"$work/dump"

docker run --detach --name "$check" --env POSTGRES_PASSWORD=check "$image" >/dev/null
# Over TCP, because the image first starts a temporary server without it.
for _ in $(seq 60); do
  docker exec "$check" pg_isready --quiet --host 127.0.0.1 && break
  sleep 1
done
docker exec --interactive "$check" \
  pg_restore --exit-on-error --no-owner --username postgres --dbname postgres \
  <"$work/dump"
migrations=$(docker exec "$check" psql --username postgres --tuples-only --no-align \
  --command 'SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NOT NULL')
if [ "$migrations" -lt 1 ]; then
  echo "The restored copy is empty." >&2
  exit 1
fi

age --recipient "$RECIPIENT" --output "$output" "$work/dump"
echo "Restored and encrypted: $migrations migrations, $(stat --format %s "$output") bytes."
