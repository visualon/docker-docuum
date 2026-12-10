# docker-cleanup

![build](https://github.com/visualon/docker-cleanup/actions/workflows/build.yml/badge.svg)
![GitHub](https://img.shields.io/github/license/visualon/docker-cleanup)
[![Renovate enabled](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com/)

Docker host cleanup image for Linux and Windows (Server 2022 and 2025): `ghcr.io/visualon/docker-cleanup`.

It ships the `docker` CLI and two tools, each run as its own container:

- [docuum](https://github.com/stepchowfun/docuum) (default entrypoint): removes the least recently used images above a size threshold
- `docker-prune`: prunes stopped containers and the build cache

> [!NOTE]
> This replaces `ghcr.io/visualon/docuum`, which is deprecated and no longer published.

## docuum

```sh
# linux
docker run -d --name docuum -v /var/run/docker.sock:/var/run/docker.sock ghcr.io/visualon/docker-cleanup --threshold '16 GB'

# windows
docker run -d --name docuum -v //./pipe/docker_engine://./pipe/docker_engine ghcr.io/visualon/docker-cleanup --threshold '30 GB'
```

## docker-prune

Prunes stopped containers and, on Linux daemons, the build cache (Windows has no BuildKit).
It runs once at start, then every `PRUNE_INTERVAL` seconds.
Images are left to docuum, and volumes are never pruned.

| Variable                | Default | Description                                    |
| ----------------------- | ------- | ---------------------------------------------- |
| `PRUNE_CONTAINER_UNTIL` | `24h`   | prune stopped containers created before this   |
| `PRUNE_BUILDER_UNTIL`   | `168h`  | prune build cache older than this (Linux only) |
| `PRUNE_INTERVAL`        | `86400` | seconds between runs                           |

```sh
# linux
docker run -d --name docker-prune -v /var/run/docker.sock:/var/run/docker.sock --entrypoint /usr/bin/dumb-init ghcr.io/visualon/docker-cleanup -- /bin/docker-prune

# windows, busybox provides sh and sleep
docker run -d --name docker-prune -v //./pipe/docker_engine://./pipe/docker_engine --entrypoint /bin/busybox ghcr.io/visualon/docker-cleanup sh /bin/docker-prune.sh
```

## Build

All images are built on Linux with `docker buildx bake`. The Windows stages only copy files, so no Windows host is needed.
The Windows images are tested on Windows runners.
