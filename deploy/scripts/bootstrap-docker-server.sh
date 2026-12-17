#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $EUID -ne 0 ]]; then
    echo "bootstrap-docker-server.sh 必须以 root 身份运行" >&2
    exit 1
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$script_dir/../.." && pwd)"

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y \
    ca-certificates \
    curl \
    docker-compose-v2 \
    docker.io

systemctl enable --now docker.service

install -d -o root -g root -m 755 \
    /opt/jay-foryou \
    /opt/jay-foryou/app \
    /opt/jay-foryou/bin
install -d -o root -g root -m 700 /var/backups/jay-foryou

install -o root -g root -m 755 \
    "$repo_root/deploy/scripts/deploy-docker-release.sh" \
    /opt/jay-foryou/bin/deploy-docker-release.sh
install -o root -g root -m 700 \
    "$repo_root/deploy/scripts/backup-mysql.sh" \
    /opt/jay-foryou/bin/backup-mysql.sh

if [[ ! -f /opt/jay-foryou/.env ]]; then
    install -o root -g root -m 600 \
        "$repo_root/deploy/env/production.env.example" \
        /opt/jay-foryou/.env
    echo "已创建 /opt/jay-foryou/.env，请填写真实生产配置"
fi

install -o root -g root -m 644 \
    "$repo_root/deploy/systemd/jay-foryou-backup.service" \
    /etc/systemd/system/jay-foryou-backup.service
install -o root -g root -m 644 \
    "$repo_root/deploy/systemd/jay-foryou-backup.timer" \
    /etc/systemd/system/jay-foryou-backup.timer

systemctl daemon-reload
systemctl enable --now jay-foryou-backup.timer

echo "Docker 服务器基础配置完成。下一步编辑 /opt/jay-foryou/.env。"
