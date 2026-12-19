# 数据库初始化与迁移

`docs/sql` 中的原始文件按以下顺序构成数据库基线：

```text
000_create_core_content_tables.sql   专辑、歌曲、电影永久建表
001_create_user.sql                  用户表
002_create_book.sql                  书籍表
003_seed_content.sql                 首批专辑、歌曲、电影、书籍数据
004_complete_content_catalog.sql     补齐歌曲、电影和书籍数据
005_create_awards_external_works.sql 奖项、合作创作表
006_seed_awards_external_works.sql   奖项、合作创作数据
```

这些内容已经按相同顺序固化到后端迁移：

```text
backend/src/main/resources/db/migration/V1__legacy_baseline.sql
```

Spring Boot 启动时由 Flyway 自动管理数据库：

- 空数据库会执行 `V1` 创建表和种子数据，再依次执行后续版本。
- 没有 Flyway 历史的已有数据库会把当前结构登记为 `V1` 基线，然后执行 `V2` 及之后的迁移。
- `V2` 会检查 `song.album_id` 是否已经引用 `album.id`，只在缺少外键时添加，重复运行不会重复创建约束。
- Docker Compose 不再把本目录挂载到 MySQL 初始化目录，数据库初始化与升级都由后端镜像内的 Flyway 迁移完成。

后续表结构变化不要再修改 `000` 或 `V1`，应新增 `V3__说明.sql`、`V4__说明.sql` 等迁移文件。`docs/sql` 仅保留为便于阅读的初始资料，不参与自动部署。

已确认在空的 MySQL 8.0 数据库执行 V1 基线后得到：

```text
album          16
song          176
movie          12
book           11
award          23
external_work  40
user            0
```
