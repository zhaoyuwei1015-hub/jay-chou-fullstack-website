package com.jaychou.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.entity.Song;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface SongMapper extends BaseMapper<Song> {

    Page<Song> selectSearchPage(
            Page<Song> page,
            @Param("albumId") Long albumId,
            @Param("keyword") String keyword
    );

    long countSearch(
            @Param("albumId") Long albumId,
            @Param("keyword") String keyword
    );
}
