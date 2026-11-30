#!/usr/bin/env bash
source "$(dirname "${BASH_SOURCE[0]}")/common.sh" || exit 1
bash "$ROOT/tools/build.sh" --all || exit 1
(cd "$RELEASE_DIR" && sha256sum com.yrell.kanban.lib-$VERSION.zip com.yrell.kanban-$VERSION.zip > SHA256SUMS) || exit 1
info "Release artifacts in $RELEASE_DIR"
