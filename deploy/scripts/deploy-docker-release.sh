#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $EUID -ne 0 ]]; then
    echo "deploy-docker-release.sh 必须以 root 身份运行" >&2
    exit 1
fi

archive="${1:?缺少发布包路径}"
release_id="${2:?缺少发布版本号}"
if [[ ! "$release_id" =~ ^[0-9a-f]{40}$ ]]; then
    echo "发布版本号必须是 40 位小写十六进制字符" >&2
    exit 1
fi
if [[ ! -f "$archive" ]]; then
    echo "找不到发布包：$archive" >&2
    exit 1
fi
if tar -tzf "$archive" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then
    echo "发布包包含不安全路径" >&2
    exit 1
fi

project_dir="/opt/jay-foryou"
app_dir="$project_dir/app"
env_file="$project_dir/.env"
if [[ ! -f "$env_file" ]]; then
    echo "缺少生产环境文件：$env_file" >&2
    exit 1
fi

incoming="$(mktemp -d "$project_dir/incoming.XXXXXX")"
cleanup() {
    rm -rf -- "$incoming"
}
trap cleanup EXIT

tar -xzf "$archive" -C "$incoming" --no-same-owner --no-same-permissions
if [[ ! -f "$incoming/compose.yml" || ! -d "$incoming/sql" ]]; then
    echo "发布包缺少 compose.yml 或 sql" >&2
    exit 1
fi

install -d -m 755 "$app_dir"
install -o root -g root -m 644 \
    "$incoming/compose.yml" \
    "$app_dir/compose.yml.new"
mv -f "$app_dir/compose.yml.new" "$app_dir/compose.yml"

if [[ ! -d "$app_dir/sql" ]]; then
    cp -R "$incoming/sql" "$app_dir/sql"
    chown -R root:root "$app_dir/sql"
    chmod -R u=rwX,g=rX,o=rX "$app_dir/sql"
fi

compose() {
    docker compose \
        --env-file "$env_file" \
        -f "$app_dir/compose.yml" \
        "$@"
}

wait_for_service() {
    local service="$1"
    local container_id status
    container_id="$(compose ps -q "$service")"
    if [[ -z "$container_id" ]]; then
        return 1
    fi
    for _ in {1..45}; do
        status="$(docker inspect \
            -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' \
            "$container_id" 2>/dev/null || true)"
        if [[ "$status" == "healthy" || "$status" == "running" ]]; then
            return 0
        fi
        if [[ "$status" == "unhealthy" || "$status" == "exited" || "$status" == "dead" ]]; then
            return 1
        fi
        sleep 1
    done
    return 1
}

tag_file="$project_dir/current-image-tag"
previous_tag="$(cat "$tag_file" 2>/dev/null || true)"
export IMAGE_TAG="$release_id"

docker compose \
    --env-file "$env_file" \
    -f "$app_dir/compose.yml" \
    pull
docker compose \
    --env-file "$env_file" \
    -f "$app_dir/compose.yml" \
    up -d --remove-orphans

if wait_for_service mysql &&
    wait_for_service backend &&
    wait_for_service web; then
    printf '%s\n' "$release_id" >"$tag_file"
    rm -f -- "$archive"
    echo "Docker 发布成功：$release_id"
    exit 0
fi

echo "新版本健康检查失败，开始回滚" >&2
compose logs --tail=100 mysql backend web >&2 || true
if [[ -n "$previous_tag" && "$previous_tag" != "$release_id" ]]; then
    export IMAGE_TAG="$previous_tag"
    compose up -d --remove-orphans
    if wait_for_service mysql &&
        wait_for_service backend &&
        wait_for_service web; then
        printf '%s\n' "$previous_tag" >"$tag_file"
        echo "已回滚到：$previous_tag" >&2
    fi
fi
exit 1
