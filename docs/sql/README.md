# 数据库初始化顺序

在空的 MySQL 8.0 数据库中按文件名顺序执行：

```text
000_create_core_content_tables.sql   专辑、歌曲、电影永久建表
001_create_user.sql                  用户表
002_create_book.sql                  书籍表
003_seed_content.sql                 首批专辑、歌曲、电影、书籍数据
004_complete_content_catalog.sql     补齐歌曲、电影和书籍数据
005_create_awards_external_works.sql 奖项、合作创作表
006_seed_awards_external_works.sql   奖项、合作创作数据
```

Docker Compose 会把本目录只读挂载到 MySQL 容器的 `/docker-entrypoint-initdb.d`。第一次用全新的 MySQL 数据卷启动时，容器会自动按文件名执行全部脚本。不要只运行 `003` 或 `004`，它们会向 `000` 创建的永久表补充数据。

每个 SQL 文件都把 `SET NAMES utf8mb4;` 放在第一条语句，确保 MySQL 容器即使以默认客户端字符集启动，也会在读取中文建表注释、种子内容和后续语句前切换到 UTF-8。不要删除这一行，否则全新数据库可能再次导入中文乱码。

初始化脚本只会在数据卷为空时自动执行。已有数据的服务器不能通过重新启动容器重新执行这些脚本；后续表结构变化需要单独编写迁移方案和备份。

已确认在空的 MySQL 8.0 数据库执行全部脚本后得到：

```text
album          16
song          176
movie          12
book           11
award          23
external_work  40
user            0
```
