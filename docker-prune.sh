#!/bin/sh
# Prunes stopped containers and, on Linux daemons, the build cache.
# Runs once at start, then every PRUNE_INTERVAL seconds.
# Images are left to docuum. Volumes are never pruned.
#
# Usage: docker-prune [--once]

set -u

PRUNE_CONTAINER_UNTIL="${PRUNE_CONTAINER_UNTIL:-24h}"
PRUNE_BUILDER_UNTIL="${PRUNE_BUILDER_UNTIL:-168h}"
PRUNE_INTERVAL="${PRUNE_INTERVAL:-86400}"

prune() {
  rc=0

  echo "$(date) pruning containers created more than ${PRUNE_CONTAINER_UNTIL} ago"
  docker container prune -f --filter "until=${PRUNE_CONTAINER_UNTIL}" || rc=1

  # the Windows daemon has no BuildKit, so there is no build cache to prune
  if [ "$(docker info --format '{{.OSType}}')" = "linux" ]; then
    echo "$(date) pruning build cache older than ${PRUNE_BUILDER_UNTIL}"
    docker builder prune -af --filter "until=${PRUNE_BUILDER_UNTIL}" || rc=1
  fi

  return "${rc}"
}

while :; do
  prune
  rc=$?
  if [ "${1:-}" = "--once" ]; then
    exit "${rc}"
  fi
  sleep "${PRUNE_INTERVAL}"
done
