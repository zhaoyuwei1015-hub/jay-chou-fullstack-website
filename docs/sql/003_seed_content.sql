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
