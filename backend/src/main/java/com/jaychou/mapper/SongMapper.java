package com.jaychou.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.jaychou.entity.Song;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface SongMapper extends BaseMapper<Song> {
}
