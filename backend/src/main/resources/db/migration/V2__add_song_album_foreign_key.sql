-- 已有旧数据库可能没有歌曲到专辑的外键。
-- 先检查 song.album_id 是否已经引用 album.id，避免重复添加约束；
-- 全新数据库已经在 V1 中包含该外键，因此本迁移会安全地成为空操作。

SET @song_album_fk_count := (
    SELECT COUNT(*)
    FROM `information_schema`.`KEY_COLUMN_USAGE`
    WHERE `TABLE_SCHEMA` = DATABASE()
      AND `TABLE_NAME` = 'song'
      AND `COLUMN_NAME` = 'album_id'
      AND `REFERENCED_TABLE_NAME` = 'album'
      AND `REFERENCED_COLUMN_NAME` = 'id'
);

SET @song_album_fk_sql := IF(
    @song_album_fk_count = 0,
    'ALTER TABLE `song` ADD CONSTRAINT `fk_song_album` FOREIGN KEY (`album_id`) REFERENCES `album` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT',
    'SELECT 1'
);

PREPARE song_album_fk_statement FROM @song_album_fk_sql;
EXECUTE song_album_fk_statement;
DEALLOCATE PREPARE song_album_fk_statement;
