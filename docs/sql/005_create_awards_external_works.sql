SET NAMES utf8mb4;

-- 奖项与“为他人创作”模块。
-- 在 jay_foryou 数据库执行；脚本可重复运行。

CREATE TABLE IF NOT EXISTS `award` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `award_year` INT NOT NULL COMMENT '获奖年份',
    `ceremony` VARCHAR(200) NOT NULL COMMENT '颁奖典礼或机构',
    `category` VARCHAR(200) NOT NULL COMMENT '奖项类别',
    `work_title` VARCHAR(200) NULL COMMENT '获奖作品，个人奖项可为空',
    `description` VARCHAR(500) NULL COMMENT '补充说明',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_award_year` (`award_year`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '周杰伦代表奖项表';

CREATE TABLE IF NOT EXISTS `external_work` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `title` VARCHAR(100) NOT NULL COMMENT '歌曲名',
    `artist` VARCHAR(100) NOT NULL COMMENT '演唱者或合作艺人',
    `roles` VARCHAR(100) NOT NULL COMMENT '周杰伦参与的角色：作词、作曲、编曲、制作等',
    `release_year` INT NULL COMMENT '发行年份',
    `description` VARCHAR(500) NULL COMMENT '补充说明',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_external_work_year` (`release_year`),
    KEY `idx_external_work_artist` (`artist`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '周杰伦为他人创作的歌曲表';
