SET NAMES utf8mb4;

-- 专辑、歌曲与电影的基础表。
-- 在 jay_foryou 数据库执行；脚本可以重复运行。

CREATE TABLE IF NOT EXISTS `album` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `title` VARCHAR(100) NOT NULL COMMENT '专辑名',
    `release_date` DATE NULL COMMENT '发行日期',
    `cover_url` VARCHAR(500) NULL COMMENT '封面地址',
    `description` VARCHAR(500) NULL COMMENT '专辑简介',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_album_title` (`title`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '音乐专辑表';

CREATE TABLE IF NOT EXISTS `song` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `title` VARCHAR(50) NOT NULL COMMENT '歌曲名',
    `album_id` BIGINT NOT NULL COMMENT '所属专辑编号',
    `duration_seconds` INT NOT NULL DEFAULT 0 COMMENT '歌曲时长（秒）',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_song_title` (`title`),
    KEY `idx_song_album_id` (`album_id`),
    CONSTRAINT `fk_song_album`
        FOREIGN KEY (`album_id`) REFERENCES `album` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '歌曲表';

CREATE TABLE IF NOT EXISTS `movie` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `title` VARCHAR(100) NOT NULL COMMENT '电影名',
    `director` VARCHAR(50) NULL COMMENT '导演',
    `release_date` DATE NULL COMMENT '上映日期',
    `duration_minutes` INT NULL COMMENT '片长（分钟）',
    `poster_url` VARCHAR(500) NULL COMMENT '海报地址',
    `description` VARCHAR(500) NULL COMMENT '简介',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_movie_title` (`title`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '电影表';
