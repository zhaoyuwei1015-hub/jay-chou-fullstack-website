#!/usr/bin/env bash
set -Eeuo pipefail

if [[ $EUID -ne 0 ]]; then
    echo "backup-mysql.sh 必须以 root 身份运行" >&2
    exit 1
fi

project_dir="/opt/jay-foryou"
backup_dir="/var/backups/jay-foryou"
install -d -m 700 "$backup_dir"
umask 077

timestamp="$(date +%Y%m%d-%H%M%S)"
final_file="$backup_dir/jay_foryou-${timestamp}.sql.gz"
temporary_file="${final_file}.tmp"

cleanup() {
    rm -f -- "$temporary_file"
}
trap cleanup EXIT

docker compose \
    --env-file "$project_dir/.env" \
    -f "$project_dir/app/compose.yml" \
    exec -T mysql \
    sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction --quick --routines --triggers --no-tablespaces --default-character-set=utf8mb4 "$MYSQL_DATABASE"' |
    gzip -9 >"$temporary_file"

gzip -t "$temporary_file"
mv "$temporary_file" "$final_file"
chmod 600 "$final_file"
find "$backup_dir" -type f -name 'jay_foryou-*.sql.gz' -mtime +14 -delete

echo "备份完成：$final_file"
