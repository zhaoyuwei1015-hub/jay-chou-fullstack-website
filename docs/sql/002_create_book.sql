SET NAMES utf8mb4;

-- 书籍表：作品库中的书籍模块。
-- 在 DBeaver 里选中 jay_foryou 库，执行本文件即可。

CREATE TABLE IF NOT EXISTS `book` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `title` VARCHAR(200) NOT NULL COMMENT '书名',
    `author` VARCHAR(100) NOT NULL COMMENT '作者',
    `publish_date` DATE NULL COMMENT '出版日期',
    `cover_url` VARCHAR(500) NULL COMMENT '封面地址',
    `description` VARCHAR(500) NULL COMMENT '简介',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_book_title` (`title`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '书籍表';
