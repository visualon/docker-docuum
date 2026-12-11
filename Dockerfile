# Linux and Windows images, all built on Linux.
# The Windows stages only copy files, because a Linux host can't run Windows RUN steps.

# renovate: datasource=github-releases depName=docuum packageName=stepchowfun/docuum
ARG DOCUUM_VERSION=0.27.4

# renovate: datasource=github-releases depName=docker packageName=moby/moby
ARG DOCKER_VERSION=28.5.2

# renovate: datasource=github-tags depName=busybox-w32 packageName=rmyorston/busybox-w32 versioning=regex:^FRP-(?<major>\d+)-g[0-9a-f]+$
ARG BUSYBOX_VERSION=FRP-6354-g5f09fb446

FROM --platform=$BUILDPLATFORM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc AS build

#=================
# linux build
#=================
FROM build AS build-linux

RUN apk add --no-cache curl

RUN mkdir /build

ARG DOCKER_VERSION
RUN set -ex; \
  curl -sSfLo file.tgz https://download.docker.com/linux/static/stable/x86_64/docker-${DOCKER_VERSION}.tgz; \
  tar xzvf file.tgz --strip 1 -C /build docker/docker; \
  /build/docker --version

ARG DOCUUM_VERSION
RUN set -ex; \
  curl -sSfLo /build/docuum https://github.com/stepchowfun/docuum/releases/download/v${DOCUUM_VERSION}/docuum-x86_64-unknown-linux-musl; \
  chmod +x /build/docuum; \
  /build/docuum --version

COPY --chmod=755 docker-prune.sh /build/docker-prune

#=================
# windows build
#=================
FROM build AS build-windows

RUN apk add --no-cache curl unzip

RUN mkdir /build

ARG DOCKER_VERSION
RUN set -ex; \
  curl -sSfLo file.zip https://download.docker.com/win/static/stable/x86_64/docker-${DOCKER_VERSION}.zip; \
  unzip -j file.zip docker/docker.exe -d /build

ARG DOCUUM_VERSION
RUN curl -sSfLo /build/docuum.exe https://github.com/stepchowfun/docuum/releases/download/v${DOCUUM_VERSION}/docuum-x86_64-pc-windows-msvc.exe

# busybox provides sh and sleep for docker-prune.sh
ARG BUSYBOX_VERSION
RUN curl -sSfLo /build/busybox.exe https://frippery.org/files/busybox/busybox-w64-${BUSYBOX_VERSION}.exe

COPY docker-prune.sh /build/docker-prune.sh

#=================
# linux
#=================
FROM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc AS linux

RUN apk add --no-cache ca-certificates tzdata dumb-init

LABEL org.opencontainers.image.authors="Michael Kriese <michael.kriese@visualon.de>" \
  org.opencontainers.image.licenses="MIT" \
  org.opencontainers.image.source="https://github.com/visualon/docker-cleanup" \
  org.opencontainers.image.url="https://github.com/visualon/docker-cleanup"

ENTRYPOINT ["/usr/bin/dumb-init", "--", "/bin/docuum"]

COPY --from=build-linux /build/ /bin/

#=================
# windows
#=================
FROM --platform=windows/amd64 mcr.microsoft.com/windows/nanoserver:ltsc2022@sha256:c977d4012a88237627951f917efb2e2f4098c952dd9d86b3423838bfa16e279b AS windows-2022

USER ContainerAdministrator

LABEL org.opencontainers.image.authors="Michael Kriese <michael.kriese@visualon.de>" \
  org.opencontainers.image.licenses="MIT" \
  org.opencontainers.image.source="https://github.com/visualon/docker-cleanup" \
  org.opencontainers.image.url="https://github.com/visualon/docker-cleanup"

ENV PATH="C:\\bin;C:\\Windows\\System32;C:\\Windows"

ENTRYPOINT ["/bin/docuum"]

COPY --from=build-windows /build/ /bin/


FROM --platform=windows/amd64 mcr.microsoft.com/windows/nanoserver:ltsc2025@sha256:f29bdbc2a50e7c954c5514c24f94016446cf161906444cc007a1e0973ceb8065 AS windows-2025

USER ContainerAdministrator

LABEL org.opencontainers.image.authors="Michael Kriese <michael.kriese@visualon.de>" \
  org.opencontainers.image.licenses="MIT" \
  org.opencontainers.image.source="https://github.com/visualon/docker-cleanup" \
  org.opencontainers.image.url="https://github.com/visualon/docker-cleanup"

ENV PATH="C:\\bin;C:\\Windows\\System32;C:\\Windows"

ENTRYPOINT ["/bin/docuum"]

COPY --from=build-windows /build/ /bin/
