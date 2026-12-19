-- Flyway V1 基线：与 docs/sql/000 到 006 保持一致。
-- 新数据库执行本文件后，再由后续迁移补充数据库约束。

-- ===== 来源：docs/sql/000_create_core_content_tables.sql =====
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

-- ===== 来源：docs/sql/001_create_user.sql =====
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

-- ===== 来源：docs/sql/002_create_book.sql =====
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

-- ===== 来源：docs/sql/003_seed_content.sql =====
SET NAMES utf8mb4;

-- 周杰伦星球示例内容。
-- 本脚本可以重复执行：已有同名专辑、歌曲、电影或书籍不会重复插入。
-- 基础资料核对日期：2026-10-23。
-- 参考资料：
--   https://www.jvrmusic.com/artist/gallery/list/1150822038412333056?lang=zh_CN&type=album
--   https://zh.wikipedia.org/wiki/周杰倫音樂作品列表
--   https://zh.wikipedia.org/wiki/周杰倫

CREATE TEMPORARY TABLE `seed_album` (
    `title` VARCHAR(100) NOT NULL,
    `release_date` DATE NOT NULL,
    `description` VARCHAR(500) NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_album` (`title`, `release_date`, `description`) VALUES
('Jay', '2000-11-07', '周杰伦的首张录音室专辑。R&B、嘻哈与古典元素在这里第一次汇合，也由此开启了他后来持续二十多年的音乐宇宙。'),
('范特西', '2001-09-14', '以更鲜明的节奏和天马行空的题材扩展华语流行乐的想象边界，《简单爱》《双截棍》《安静》等作品成为一代人的共同记忆。'),
('八度空间', '2002-07-18', '延续周杰伦标志性的节奏与旋律写法，在青春、战争、亲情和东方意象之间展开一张层次丰富的音乐地图。'),
('叶惠美', '2003-07-31', '以母亲的名字命名，专辑在钢琴、弦乐与东方旋律之间取得平衡，《以父之名》《晴天》《东风破》都是其中的代表。'),
('七里香', '2004-08-03', '夏日、校园与东方诗意交织的一张专辑，旋律明亮而细腻，收录《七里香》《借口》《搁浅》等作品。'),
('十一月的萧邦', '2005-11-01', '以钢琴诗人萧邦为题，古典气质贯穿整张作品，《夜曲》《发如雪》《枫》《一路向北》构成深秋般的听感。'),
('依然范特西', '2006-09-05', '把中国风、说唱与流行旋律再次组合，《千里之外》《听妈妈的话》《菊花台》《本草纲目》等歌曲展现宽广题材。'),
('我很忙', '2007-11-02', '一张兼顾轻快节奏与细腻抒情的作品，《青花瓷》《彩虹》《蒲公英的约定》《最长的电影》均收录其中。'),
('魔杰座', '2008-10-15', '魔术、想象与日常生活交错，收录《稻香》《给我一首歌的时间》《说好的幸福呢》《兰亭序》等作品。'),
('跨时代', '2010-05-18', '电子、古典与流行元素继续融合，《烟花易冷》《说了再见》《超人不会飞》等作品留下鲜明的阶段印记。'),
('惊叹号', '2011-11-11', '节奏明快、电子色彩浓厚的一张专辑，在轻松玩心与抒情表达之间切换，收录《你好吗》《琴伤》等作品。'),
('十二新作', '2012-12-28', '十二首作品覆盖爱情、古风、校园和生活题材，《明明就》《红尘客栈》《大笨钟》等歌曲广为流传。'),
('哎呦，不错哦', '2014-12-26', '幽默感与抒情旋律同时出现，《算什么男人》《手写的从前》《听爸爸的话》收录于这张专辑。'),
('周杰伦的床边故事', '2016-06-24', '把童话、家庭与浪漫想象装进一张专辑，《告白气球》《不该》《前世情人》等歌曲带来新的流行记忆。'),
('最伟大的作品', '2022-07-15', '以艺术史与旅行作为灵感，将多首此前发布的单曲与新作集结，《最伟大的作品》《还在流浪》《Mojito》等收录其中。'),
('太阳之子', '2026-03-25', '周杰伦第十六张录音室专辑，延续流行旋律与跨地域创作视角，收录《太阳之子》《西西里》《女儿殿下》《圣诞星》等作品。');

INSERT INTO `album` (`title`, `release_date`, `description`)
SELECT `seed_album`.`title`, `seed_album`.`release_date`, `seed_album`.`description`
FROM `seed_album`
WHERE NOT EXISTS (
    SELECT 1 FROM `album` WHERE `album`.`title` = `seed_album`.`title`
);

UPDATE `album`
JOIN `seed_album` ON `album`.`title` = `seed_album`.`title`
SET
    `album`.`release_date` = COALESCE(`album`.`release_date`, `seed_album`.`release_date`),
    `album`.`description` = CASE
        WHEN `album`.`description` IS NULL OR `album`.`description` = ''
            THEN `seed_album`.`description`
        ELSE `album`.`description`
    END;

CREATE TEMPORARY TABLE `seed_song` (
    `title` VARCHAR(50) NOT NULL,
    `album_title` VARCHAR(100) NOT NULL,
    `duration_seconds` INT NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_song` (`title`, `album_title`, `duration_seconds`) VALUES
('可爱女人', 'Jay', 249),
('星晴', 'Jay', 284),
('龙卷风', 'Jay', 255),
('简单爱', '范特西', 269),
('双截棍', '范特西', 201),
('安静', '范特西', 334),
('开不了口', '范特西', 284),
('暗号', '八度空间', 268),
('回到过去', '八度空间', 231),
('最后的战役', '八度空间', 289),
('半岛铁盒', '八度空间', 320),
('晴天', '叶惠美', 269),
('东风破', '叶惠美', 316),
('以父之名', '叶惠美', 341),
('三年二班', '叶惠美', 279),
('七里香', '七里香', 299),
('借口', '七里香', 254),
('搁浅', '七里香', 252),
('外婆', '七里香', 235),
('夜曲', '十一月的萧邦', 226),
('发如雪', '十一月的萧邦', 299),
('枫', '十一月的萧邦', 267),
('一路向北', '十一月的萧邦', 295),
('听妈妈的话', '依然范特西', 262),
('千里之外', '依然范特西', 224),
('菊花台', '依然范特西', 276),
('本草纲目', '依然范特西', 208),
('青花瓷', '我很忙', 239),
('彩虹', '我很忙', 263),
('蒲公英的约定', '我很忙', 267),
('最长的电影', '我很忙', 245),
('稻香', '魔杰座', 223),
('给我一首歌的时间', '魔杰座', 252),
('说好的幸福呢', '魔杰座', 241),
('兰亭序', '魔杰座', 252),
('烟花易冷', '跨时代', 283),
('说了再见', '跨时代', 282),
('超人不会飞', '跨时代', 300),
('好久不见', '跨时代', 277),
('惊叹号', '惊叹号', 192),
('你好吗', '惊叹号', 280),
('琴伤', '惊叹号', 240),
('Mine Mine', '惊叹号', 280),
('明明就', '十二新作', 275),
('红尘客栈', '十二新作', 252),
('大笨钟', '十二新作', 276),
('哪里都是你', '十二新作', 262),
('算什么男人', '哎呦，不错哦', 250),
('手写的从前', '哎呦，不错哦', 266),
('听爸爸的话', '哎呦，不错哦', 251),
('鞋子特大号', '哎呦，不错哦', 206),
('告白气球', '周杰伦的床边故事', 215),
('不该', '周杰伦的床边故事', 285),
('前世情人', '周杰伦的床边故事', 248),
('床边故事', '周杰伦的床边故事', 240),
('最伟大的作品', '最伟大的作品', 285),
('还在流浪', '最伟大的作品', 253),
('说好不哭', '最伟大的作品', 257),
('Mojito', '最伟大的作品', 185),
('等你下课', '最伟大的作品', 273),
('太阳之子', '太阳之子', 297),
('西西里', '太阳之子', 229),
('女儿殿下', '太阳之子', 224),
('圣诞星', '太阳之子', 181);

UPDATE `song`
JOIN `seed_song` ON `song`.`title` = `seed_song`.`title`
JOIN `album` ON `song`.`album_id` = `album`.`id` AND `album`.`title` = `seed_song`.`album_title`
SET `song`.`duration_seconds` = `seed_song`.`duration_seconds`
WHERE `song`.`duration_seconds` = 0;

INSERT INTO `song` (`title`, `album_id`, `duration_seconds`)
SELECT `seed_song`.`title`, `album`.`id`, `seed_song`.`duration_seconds`
FROM `seed_song`
JOIN `album` ON `album`.`title` = `seed_song`.`album_title`
WHERE NOT EXISTS (
    SELECT 1
    FROM `song`
    WHERE `song`.`title` = `seed_song`.`title`
      AND `song`.`album_id` = `album`.`id`
);

CREATE TEMPORARY TABLE `seed_movie` (
    `title` VARCHAR(100) NOT NULL,
    `director` VARCHAR(50) NOT NULL,
    `release_date` DATE NOT NULL,
    `duration_minutes` INT NOT NULL,
    `description` VARCHAR(500) NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_movie` (`title`, `director`, `release_date`, `duration_minutes`, `description`) VALUES
('寻找周杰伦', '林爱华', '2003-11-13', 100, '周杰伦首次参演电影，以寻找偶像的旅程串联起那个年代的都市爱情与音乐记忆。'),
('满城尽带黄金甲', '张艺谋', '2006-12-14', 114, '周杰伦参演的古装电影，宫廷权力与家族命运在华丽而压抑的空间中展开。'),
('功夫灌篮', '朱延平', '2008-02-07', 99, '把篮球、功夫和喜剧元素放在一起的轻松商业片，周杰伦饰演拥有特殊身手的方世杰。'),
('刺陵', '朱延平', '2009-12-09', 110, '融合寻宝、冒险与动作元素的电影，周杰伦饰演乔飞，与同伴踏上沙漠古城之旅。'),
('青蜂侠', '米歇尔·冈瑞', '2011-01-14', 119, '周杰伦进军好莱坞的演员作品，饰演青蜂侠的搭档加藤，并为影片贡献音乐。'),
('逆战', '林超贤', '2012-01-17', 122, '动作与亲情交织的电影，周杰伦饰演万飞，在危险任务中面对兄弟与家庭的选择。'),
('惊天魔盗团2', '朱浩伟', '2016-06-24', 129, '周杰伦参演的好莱坞魔术题材电影，并为影片创作中文主题曲《Now You See Me》。'),
('一万公里的约定', '洪昇扬', '2016-12-16', 105, '周杰伦担任监制的青春运动电影，以长跑和梦想为主线，记录年轻人向终点奔跑的过程。'),
('叱咤风云', '陈奕先', '2021-01-15', 105, '以职业赛车为题材的电影，周杰伦参与监制，并延续他对赛车与速度的兴趣。');

INSERT INTO `movie` (`title`, `director`, `release_date`, `duration_minutes`, `description`)
SELECT `seed_movie`.`title`, `seed_movie`.`director`, `seed_movie`.`release_date`,
       `seed_movie`.`duration_minutes`, `seed_movie`.`description`
FROM `seed_movie`
WHERE NOT EXISTS (
    SELECT 1 FROM `movie` WHERE `movie`.`title` = `seed_movie`.`title`
);

CREATE TEMPORARY TABLE `seed_book` (
    `title` VARCHAR(200) NOT NULL,
    `author` VARCHAR(100) NOT NULL,
    `publish_date` DATE NULL,
    `description` VARCHAR(500) NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_book` (`title`, `author`, `publish_date`, `description`) VALUES
('半岛铁盒', '方文山', '2002-02-25', '方文山的图文作品，以文字和影像记录歌词背后的意象，也成为周杰伦作品宇宙的重要延伸。'),
('D调的华丽', '周杰伦', '2004-11-22', '周杰伦主导文字与影像内容的生活记录书，呈现舞台之外的日常观察与创作状态。'),
('周杰伦头文字D事件簿', '华人版图编辑部', '2005-07-15', '围绕电影《头文字D》制作的幕后图文书，收录拍摄过程、角色与赛车世界的记录。'),
('不能说的秘密电影创作琴谱', '周杰伦', '2007-09-21', '围绕电影《不能说的秘密》整理的钢琴创作琴谱，把电影中的旋律带回琴键。'),
('音乐＝影像≠音乐', '周杰伦', '2011-01-26', '从音乐与影像的关系出发，记录周杰伦对创作、拍摄与表达的思考。');

INSERT INTO `book` (`title`, `author`, `publish_date`, `description`)
SELECT `seed_book`.`title`, `seed_book`.`author`, `seed_book`.`publish_date`, `seed_book`.`description`
FROM `seed_book`
WHERE NOT EXISTS (
    SELECT 1 FROM `book` WHERE `book`.`title` = `seed_book`.`title`
);

DROP TEMPORARY TABLE `seed_song`;
DROP TEMPORARY TABLE `seed_album`;
DROP TEMPORARY TABLE `seed_movie`;
DROP TEMPORARY TABLE `seed_book`;

-- ===== 来源：docs/sql/004_complete_content_catalog.sql =====
SET NAMES utf8mb4;

-- 补齐周杰伦录音室专辑完整曲目、缺失电影和书籍。
-- 可重复执行；已存在的同名专辑、歌曲、电影和书籍不会重复插入。
-- 曲目与时长核对来源：
--   https://zh.wikipedia.org/wiki/周杰倫音樂作品列表
--   https://zh.wikipedia.org/wiki/周杰倫
-- 核对日期：2026-10-24。

CREATE TEMPORARY TABLE `seed_song_full` (
    `title` VARCHAR(50) NOT NULL,
    `album_title` VARCHAR(100) NOT NULL,
    `duration_seconds` INT NOT NULL DEFAULT 0
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_song_full` (`title`, `album_title`, `duration_seconds`) VALUES
('可爱女人', 'Jay', 237),
('完美主义', 'Jay', 241),
('星晴', 'Jay', 256),
('娘子', 'Jay', 266),
('斗牛', 'Jay', 275),
('黑色幽默', 'Jay', 279),
('伊斯坦堡', 'Jay', 205),
('印地安老斑鸠', 'Jay', 301),
('龙卷风', 'Jay', 246),
('反方向的钟', 'Jay', 257),
('爱在西元前', '范特西', 230),
('爸 我回来了', '范特西', 231),
('简单爱', '范特西', 268),
('忍者', '范特西', 155),
('开不了口', '范特西', 286),
('上海一九四三', '范特西', 193),
('对不起', '范特西', 225),
('威廉古堡', '范特西', 235),
('双截棍', '范特西', 201),
('安静', '范特西', 330),
('半兽人', '八度空间', 245),
('半岛铁盒', '八度空间', 317),
('暗号', '八度空间', 269),
('龙拳', '八度空间', 272),
('火车叨位去', '八度空间', 274),
('分裂', '八度空间', 252),
('爷爷泡的茶', '八度空间', 238),
('回到过去', '八度空间', 231),
('米兰的小铁匠', '八度空间', 238),
('最后的战役', '八度空间', 251),
('以父之名', '叶惠美', 339),
('懦夫', '叶惠美', 216),
('晴天', '叶惠美', 269),
('三年二班', '叶惠美', 280),
('东风破', '叶惠美', 313),
('你听得到', '叶惠美', 229),
('同一种调调', '叶惠美', 230),
('她的睫毛', '叶惠美', 232),
('爱情悬崖', '叶惠美', 259),
('梯田', '叶惠美', 213),
('双刀', '叶惠美', 291),
('我的地盘', '七里香', 242),
('七里香', '七里香', 297),
('借口', '七里香', 258),
('外婆', '七里香', 242),
('将军', '七里香', 202),
('搁浅', '七里香', 238),
('乱舞春秋', '七里香', 277),
('困兽之斗', '七里香', 267),
('园游会', '七里香', 253),
('止战之殇', '七里香', 274),
('夜曲', '十一月的萧邦', 226),
('蓝色风暴', '十一月的萧邦', 245),
('发如雪', '十一月的萧邦', 299),
('黑色毛衣', '十一月的萧邦', 248),
('四面楚歌', '十一月的萧邦', 250),
('枫', '十一月的萧邦', 267),
('浪漫手机', '十一月的萧邦', 240),
('逆鳞', '十一月的萧邦', 232),
('麦芽糖', '十一月的萧邦', 260),
('珊瑚海', '十一月的萧邦', 258),
('飘移', '十一月的萧邦', 226),
('一路向北', '十一月的萧邦', 295),
('夜的第七章', '依然范特西', 228),
('听妈妈的话', '依然范特西', 265),
('千里之外', '依然范特西', 256),
('本草纲目', '依然范特西', 209),
('退后', '依然范特西', 261),
('红模仿', '依然范特西', 185),
('心雨', '依然范特西', 269),
('白色风车', '依然范特西', 272),
('迷迭香', '依然范特西', 251),
('菊花台', '依然范特西', 293),
('霍元甲', '依然范特西', 277),
('牛仔很忙', '我很忙', 168),
('彩虹', '我很忙', 263),
('青花瓷', '我很忙', 239),
('阳光宅男', '我很忙', 222),
('蒲公英的约定', '我很忙', 247),
('无双', '我很忙', 233),
('我不配', '我很忙', 288),
('扯', '我很忙', 210),
('甜甜的', '我很忙', 243),
('最长的电影', '我很忙', 235),
('龙战骑士', '魔杰座', 271),
('给我一首歌的时间', '魔杰座', 253),
('蛇舞', '魔杰座', 174),
('花海', '魔杰座', 264),
('魔术先生', '魔杰座', 227),
('说好的幸福呢', '魔杰座', 256),
('兰亭序', '魔杰座', 253),
('流浪诗人', '魔杰座', 169),
('时光机', '魔杰座', 311),
('乔克叔叔', '魔杰座', 256),
('稻香', '魔杰座', 223),
('跨时代', '跨时代', 194),
('说了再见', '跨时代', 282),
('烟花易冷', '跨时代', 263),
('免费教学录影带', '跨时代', 238),
('好久不见', '跨时代', 252),
('雨下一整晚', '跨时代', 256),
('嘻哈空姐', '跨时代', 168),
('我落泪·情绪零碎', '跨时代', 258),
('爱的飞行日记', '跨时代', 254),
('自导自演', '跨时代', 255),
('超人不会飞', '跨时代', 299),
('惊叹号', '惊叹号', 231),
('迷魂曲', '惊叹号', 230),
('Mine Mine', '惊叹号', 268),
('公主病', '惊叹号', 218),
('你好吗', '惊叹号', 224),
('疗伤烧肉粽', '惊叹号', 187),
('琴伤', '惊叹号', 199),
('水手怕水', '惊叹号', 161),
('世界未末日', '惊叹号', 263),
('皮影戏', '惊叹号', 209),
('超跑女神', '惊叹号', 156),
('四季列车', '十二新作', 160),
('手语', '十二新作', 289),
('公公偏头痛', '十二新作', 183),
('明明就', '十二新作', 258),
('傻笑', '十二新作', 290),
('比较大的大提琴', '十二新作', 253),
('爱你没差', '十二新作', 281),
('红尘客栈', '十二新作', 274),
('梦想启动', '十二新作', 205),
('大笨钟', '十二新作', 243),
('哪里都是你', '十二新作', 279),
('乌克丽丽', '十二新作', 175),
('阳明山', '哎呦，不错哦', 152),
('窃爱', '哎呦，不错哦', 204),
('算什么男人', '哎呦，不错哦', 288),
('天涯过客', '哎呦，不错哦', 253),
('怎么了', '哎呦，不错哦', 232),
('一口气全念对', '哎呦，不错哦', 158),
('我要夏天', '哎呦，不错哦', 219),
('手写的从前', '哎呦，不错哦', 297),
('鞋子特大号', '哎呦，不错哦', 221),
('听爸爸的话', '哎呦，不错哦', 263),
('美人鱼', '哎呦，不错哦', 219),
('听见下雨的声音', '哎呦，不错哦', 279),
('床边故事', '周杰伦的床边故事', 226),
('说走就走', '周杰伦的床边故事', 266),
('一点点', '周杰伦的床边故事', 221),
('前世情人', '周杰伦的床边故事', 201),
('英雄', '周杰伦的床边故事', 202),
('不该', '周杰伦的床边故事', 290),
('土耳其冰淇淋', '周杰伦的床边故事', 196),
('告白气球', '周杰伦的床边故事', 215),
('Now You See Me', '周杰伦的床边故事', 175),
('爱情废柴', '周杰伦的床边故事', 286),
('Intro', '最伟大的作品', 29),
('最伟大的作品', '最伟大的作品', 244),
('还在流浪', '最伟大的作品', 266),
('说好不哭', '最伟大的作品', 220),
('红颜如霜', '最伟大的作品', 257),
('不爱我就拉倒', '最伟大的作品', 246),
('Mojito', '最伟大的作品', 185),
('错过的烟火', '最伟大的作品', 258),
('等你下课', '最伟大的作品', 270),
('粉色海洋', '最伟大的作品', 187),
('倒影', '最伟大的作品', 234),
('我是如此相信', '最伟大的作品', 265),
('太阳之子', '太阳之子', 297),
('西西里', '太阳之子', 229),
('那天下雨了', '太阳之子', 223),
('湘女多情', '太阳之子', 238),
('谁稀罕', '太阳之子', 262),
('七月的极光', '太阳之子', 193),
('爱琴海', '太阳之子', 214),
('I Do', '太阳之子', 216),
('圣徒', '太阳之子', 175),
('女儿殿下', '太阳之子', 224),
('淘金小镇', '太阳之子', 250),
('乡间的路', '太阳之子', 202),
('圣诞星', '太阳之子', 181);

UPDATE `song`
JOIN `seed_song_full`
    ON `song`.`title` = `seed_song_full`.`title`
JOIN `album`
    ON `song`.`album_id` = `album`.`id`
   AND `album`.`title` = `seed_song_full`.`album_title`
SET `song`.`duration_seconds` = `seed_song_full`.`duration_seconds`
WHERE `song`.`duration_seconds` = 0;

INSERT INTO `song` (`title`, `album_id`, `duration_seconds`)
SELECT `seed_song_full`.`title`, `album`.`id`, `seed_song_full`.`duration_seconds`
FROM `seed_song_full`
JOIN `album` ON `album`.`title` = `seed_song_full`.`album_title`
WHERE NOT EXISTS (
    SELECT 1
    FROM `song`
    WHERE `song`.`title` = `seed_song_full`.`title`
      AND `song`.`album_id` = `album`.`id`
);

CREATE TEMPORARY TABLE `seed_movie_extra` (
    `title` VARCHAR(100) NOT NULL,
    `director` VARCHAR(50) NULL,
    `release_date` DATE NULL,
    `duration_minutes` INT NULL,
    `description` VARCHAR(500) NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_movie_extra` (`title`, `director`, `release_date`, `duration_minutes`, `description`) VALUES
('自行我路', '杜琪峰', '2005-03-22', NULL, '第29届香港国际电影节揭幕慈善短片，周杰伦与古天乐、吴建豪、陈冠希共同出演。'),
('苏乞儿', '袁和平', '2010-02-09', 115, '周杰伦在片中饰演武神，影片结合传统武术、3D特效与苏灿的传奇经历。'),
('练爱iNG', '林暐恒', '2020-03-13', NULL, '由林暐恒自编自导自演的喜剧电影，周杰伦友情客串出演。');

INSERT INTO `movie` (`title`, `director`, `release_date`, `duration_minutes`, `description`)
SELECT `title`, `director`, `release_date`, `duration_minutes`, `description`
FROM `seed_movie_extra`
WHERE NOT EXISTS (
    SELECT 1 FROM `movie` WHERE `movie`.`title` = `seed_movie_extra`.`title`
);

CREATE TEMPORARY TABLE `seed_book_extra` (
    `title` VARCHAR(200) NOT NULL,
    `author` VARCHAR(100) NOT NULL,
    `publish_date` DATE NULL,
    `description` VARCHAR(500) NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_book_extra` (`title`, `author`, `publish_date`, `description`) VALUES
('声色系情缘', '郑梓灵', '2004-02-21', '围绕音乐、声音与情感展开的文字作品，是早期周杰伦相关出版物之一。'),
('周杰伦：太阳的背后不是光', '刘冬吉', '2005-08-01', '以成长与求学经历为线索记录周杰伦成名前的故事，收录于人物求学主题丛书。'),
('周杰伦的成长密码', '阿Jay', '2007-03-01', '从成长经历、音乐创作和公众形象等角度整理周杰伦的早期发展轨迹。'),
('不能说的秘密电影改编小说', '橘子', '2007-09-21', '根据电影《不能说的秘密》改编的文字小说，补充琴房、时空和人物关系的叙事细节。'),
('天台', '周杰伦', '2013-07-01', '周杰伦首部电影原著小说，与自编自导电影《天台爱情》同步推出，补充银幕之外的人物与世界观。'),
('无与伦比：周杰伦天台电影导览手册', '周杰伦', '2013-07-01', '围绕电影《天台爱情》的图文导览手册，收录主创访谈、剧照与幕后拍摄记录。');

INSERT INTO `book` (`title`, `author`, `publish_date`, `description`)
SELECT `title`, `author`, `publish_date`, `description`
FROM `seed_book_extra`
WHERE NOT EXISTS (
    SELECT 1 FROM `book` WHERE `book`.`title` = `seed_book_extra`.`title`
);

DROP TEMPORARY TABLE `seed_song_full`;
DROP TEMPORARY TABLE `seed_movie_extra`;
DROP TEMPORARY TABLE `seed_book_extra`;

-- ===== 来源：docs/sql/005_create_awards_external_works.sql =====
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

-- ===== 来源：docs/sql/006_seed_awards_external_works.sql =====
SET NAMES utf8mb4;

-- 周杰伦代表奖项与为他人创作歌曲。
-- 可重复执行。
-- 主要核对来源：
--   https://zh.wikipedia.org/wiki/周杰伦获奖与提名列表
--   https://zh.wikipedia.org/wiki/周杰倫創作作品列表
-- 核对日期：2026-10-24。

CREATE TEMPORARY TABLE `seed_award` (
    `award_year` INT NOT NULL,
    `ceremony` VARCHAR(200) NOT NULL,
    `category` VARCHAR(200) NOT NULL,
    `work_title` VARCHAR(200) NULL,
    `description` VARCHAR(500) NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_award` (`award_year`, `ceremony`, `category`, `work_title`, `description`) VALUES
(2001, '第12届台湾金曲奖', '最佳流行音乐演唱专辑奖', '《Jay》', '周杰伦首张录音室专辑获得金曲奖年度专辑类奖项。'),
(2001, '第24届十大中文金曲', '优秀国语歌曲金奖', '《星晴》', '《星晴》获得香港十大中文金曲优秀国语歌曲金奖。'),
(2001, '第1届全球华语歌曲排行榜', '年度二十大金曲', '《星晴》', '出道首年即进入全球华语歌曲排行榜年度金曲名单。'),
(2002, '第13届台湾金曲奖', '最佳流行音乐演唱专辑奖', '《范特西》', '《范特西》获得最佳流行音乐演唱专辑奖。'),
(2002, '第13届台湾金曲奖', '最佳专辑制作人奖', '《范特西》', '周杰伦以专辑制作人身份获奖。'),
(2002, '第13届台湾金曲奖', '最佳作曲人奖', '《爱在西元前》', '周杰伦凭《爱在西元前》获得最佳作曲人奖。'),
(2003, '第25届十大中文金曲', '优秀国语歌曲金奖', '《安静》', '《安静》获得优秀国语歌曲金奖。'),
(2004, '第15届台湾金曲奖', '最佳流行音乐演唱专辑奖', '《叶惠美》', '《叶惠美》获得最佳流行音乐演唱专辑奖。'),
(2004, '世界音乐大奖', '大中华区最畅销艺人', NULL, '凭《七里香》时期的市场成绩获得世界音乐大奖地区奖项。'),
(2006, '世界音乐大奖', '大中华区最畅销艺人', NULL, '连续获得世界音乐大奖大中华区最畅销艺人。'),
(2007, '第18届台湾金曲奖', '最佳单曲制作人奖', '《霍元甲》', '周杰伦凭《霍元甲》获得最佳单曲制作人奖。'),
(2007, '世界音乐大奖', '大中华区最畅销艺人', NULL, '连续获得世界音乐大奖大中华区最畅销艺人。'),
(2008, '第19届台湾金曲奖', '年度歌曲奖', '《青花瓷》', '《青花瓷》获得年度歌曲奖。'),
(2008, '第19届台湾金曲奖', '最佳作曲人奖', '《青花瓷》', '周杰伦凭《青花瓷》获得最佳作曲人奖。'),
(2008, '第19届台湾金曲奖', '演奏类最佳专辑制作人奖', '《不能说的秘密》', '电影原声专辑获得演奏类最佳专辑制作人奖。'),
(2008, '第19届台湾金曲奖', '演奏类最佳作曲人奖', '《琴房》', '周杰伦与 Terdsak Janpan 凭《琴房》获奖。'),
(2008, '世界音乐大奖', '大中华区最畅销艺人', NULL, '连续获得世界音乐大奖大中华区最畅销艺人。'),
(2009, '第20届台湾金曲奖', '年度歌曲奖', '《稻香》', '《稻香》获得年度歌曲奖。'),
(2009, '第20届台湾金曲奖', '最佳国语男歌手奖', '《魔杰座》', '周杰伦凭《魔杰座》获得最佳国语男歌手奖。'),
(2009, '第20届台湾金曲奖', '最佳音乐录影带奖', '《魔术先生》', '周杰伦执导的《魔术先生》音乐录影带获奖。'),
(2011, '第22届台湾金曲奖', '最佳国语专辑奖', '《跨时代》', '《跨时代》获得最佳国语专辑奖。'),
(2011, '第22届台湾金曲奖', '最佳国语男歌手奖', '《跨时代》', '周杰伦再次获得最佳国语男歌手奖。'),
(2023, 'IFPI 全球畅销专辑榜', '全球年度畅销专辑冠军', '《最伟大的作品》', 'IFPI 公布《最伟大的作品》为 2022 年全球畅销专辑榜冠军。');

INSERT INTO `award` (`award_year`, `ceremony`, `category`, `work_title`, `description`)
SELECT `award_year`, `ceremony`, `category`, `work_title`, `description`
FROM `seed_award`
WHERE NOT EXISTS (
    SELECT 1
    FROM `award`
    WHERE `award`.`award_year` = `seed_award`.`award_year`
      AND `award`.`ceremony` = `seed_award`.`ceremony`
      AND `award`.`category` = `seed_award`.`category`
      AND (
          (`award`.`work_title` IS NULL AND `seed_award`.`work_title` IS NULL)
          OR `award`.`work_title` = `seed_award`.`work_title`
      )
);

CREATE TEMPORARY TABLE `seed_external_work` (
    `title` VARCHAR(100) NOT NULL,
    `artist` VARCHAR(100) NOT NULL,
    `roles` VARCHAR(100) NOT NULL,
    `release_year` INT NULL,
    `description` VARCHAR(500) NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO `seed_external_work` (`title`, `artist`, `roles`, `release_year`, `description`) VALUES
('世界末日', '咻比嘟哗', '作词、作曲', 1998, '周杰伦早期为咻比嘟哗创作的作品之一。'),
('三暝三日', '吴宗宪', '作曲', 1998, '周杰伦出道前为吴宗宪创作的作品。'),
('屋顶', '吴宗宪、温岚', '作曲', 1999, '后来周杰伦与温岚也重新演绎过这首对唱歌曲。'),
('蜗牛', '许茹芸', '作词、作曲', 1999, '由周杰伦作词作曲的励志歌曲，后被广泛传唱。'),
('你比从前快乐', '吴宗宪', '作曲', 1999, '周杰伦早期创作的抒情作品。'),
('落雨声', '江蕙', '作曲', 1999, '由方文山作词、周杰伦作曲的闽南语歌曲。'),
('姐你睡了吗', '徐若瑄', '作曲', 1999, '周杰伦为徐若瑄创作的作品。'),
('刀马旦', '李玟', '作曲', 2001, '周杰伦与方文山参与创作的中国风歌曲。'),
('你怎么连话都说不清楚', '蔡依林', '作曲', 2001, '周杰伦为蔡依林创作的代表作之一。'),
('命中注定', '4 in Love', '作曲', 2001, '周杰伦为女子组合 4 in Love 创作。'),
('一壶乡愁', '刘德华', '作曲', 2001, '周杰伦作曲、方文山作词。'),
('热带雨林', 'S.H.E', '作曲', 2002, '周杰伦为 S.H.E 创作的热门歌曲。'),
('谁是白痴', '王雪娥', '作曲', 2002, '收录于王雪娥专辑《滑步向左》。'),
('说爱你', '蔡依林', '作曲', 2003, '周杰伦为蔡依林创作的代表作之一。'),
('布拉格广场', '蔡依林', '作曲', 2003, '周杰伦作曲并与方文山合作的作品。'),
('骑士精神', '蔡依林', '作词、作曲', 2003, '周杰伦参与词曲创作。'),
('河滨公园', 'S.H.E', '作曲', 2003, '收录于 S.H.E 专辑《Super Star》。'),
('倒带', '蔡依林', '作曲', 2004, '周杰伦为蔡依林创作的抒情歌曲。'),
('海盗', '蔡依林', '作曲', 2004, '收录于蔡依林专辑《城堡》。'),
('夏天的风', '温岚', '作曲', 2004, '周杰伦为温岚创作的夏日主题歌曲。'),
('祝我生日快乐', '温岚', '作曲', 2004, '收录于温岚专辑《温式效应》。'),
('瓦解', '南拳妈妈', '作曲', 2004, '周杰伦为南拳妈妈创作的作品。'),
('自我催眠', '罗志祥', '作曲', 2005, '周杰伦为罗志祥创作的歌曲。'),
('失忆', '梁静茹', '作词、作曲', 2006, '周杰伦参与词曲创作。'),
('触电', 'S.H.E', '作曲', 2006, '周杰伦为 S.H.E 创作的作品。'),
('淘汰', '陈奕迅', '作词、作曲', 2007, '周杰伦为陈奕迅创作的代表作品。'),
('小小', '容祖儿', '作曲', 2007, '周杰伦作曲、方文山作词。'),
('如果你也听说', '张惠妹', '作曲', 2007, '周杰伦为张惠妹创作的抒情歌曲。'),
('亲爱的那不是爱情', '张韶涵', '作曲', 2007, '收录于张韶涵专辑《Ang 5.0》。'),
('安静了', 'S.H.E', '作曲', 2008, '与周杰伦作品《安静》形成呼应的创作。'),
('晴天娃娃', '江语晨', '作词、作曲', 2008, '周杰伦参与词曲创作。'),
('带我飞', '林志玲', '作曲', 2009, '电影《刺陵》主题曲，由周杰伦作曲。'),
('夏天', '李玖哲', '作曲', 2010, '收录于李玖哲专辑《好玖》。'),
('I Can Fly', '陈冠希', '作词、作曲', 2010, '周杰伦与陈冠希共同参与创作。'),
('幸福微甜', 'Super Junior-M', '作曲', 2011, '周杰伦为 Super Junior-M 创作。'),
('刀锋偏冷', '李宇春', '作曲', 2012, '电影《血滴子》主题曲。'),
('听见下雨的声音', '魏如昀', '作曲', 2013, '同名电影主题曲，后来周杰伦也重新演唱。'),
('剩下的盛夏', 'TFBOYS', '作曲', 2015, '周杰伦为 TFBOYS 创作的校园主题歌曲。'),
('连名带姓', '张惠妹', '作曲', 2017, '收录于张惠妹专辑《偷故事的人》。'),
('等风雨经过', '张学友', '作曲', 2020, '周杰伦作曲、方文山作词，为抗疫创作的公益歌曲。');

INSERT INTO `external_work` (`title`, `artist`, `roles`, `release_year`, `description`)
SELECT `title`, `artist`, `roles`, `release_year`, `description`
FROM `seed_external_work`
WHERE NOT EXISTS (
    SELECT 1
    FROM `external_work`
    WHERE `external_work`.`title` = `seed_external_work`.`title`
      AND `external_work`.`artist` = `seed_external_work`.`artist`
);

DROP TEMPORARY TABLE `seed_award`;
DROP TEMPORARY TABLE `seed_external_work`;

