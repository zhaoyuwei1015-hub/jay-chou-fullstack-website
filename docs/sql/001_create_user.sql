SET NAMES utf8mb4;

-- 用户表：注册登录模块的第一块地基。
-- 在 DBeaver 里选中 jay_foryou 库，执行本文件即可。

CREATE TABLE IF NOT EXISTS `user` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `username` VARCHAR(50) NOT NULL COMMENT '登录名',
    `password` VARCHAR(100) NOT NULL COMMENT 'BCrypt 密码哈希，绝不存明文',
    `nickname` VARCHAR(50) NULL COMMENT '昵称',
    `avatar_url` VARCHAR(500) NULL COMMENT '头像地址',
    `role` VARCHAR(20) NOT NULL DEFAULT 'USER' COMMENT '角色：USER 普通用户，ADMIN 管理员',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_user_username` (`username`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci
  COMMENT = '用户表';

-- 注册出来的账号默认是普通用户 USER。
-- 想让某个账号能管理内容，注册后执行下面这句，把用户名换成你自己的：
-- UPDATE `user` SET `role` = 'ADMIN' WHERE `username` = '你的用户名';
