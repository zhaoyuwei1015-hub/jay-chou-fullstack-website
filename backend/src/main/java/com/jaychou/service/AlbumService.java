package com.jaychou.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.BusinessException;
import com.jaychou.common.PageResult;
import com.jaychou.dto.AlbumCreateRequest;
import com.jaychou.entity.Album;
import com.jaychou.entity.Song;
import com.jaychou.mapper.AlbumMapper;
import com.jaychou.mapper.SongMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AlbumService {

    private final AlbumMapper albumMapper;
    private final SongMapper songMapper;

    public AlbumService(AlbumMapper albumMapper, SongMapper songMapper) {
        this.albumMapper = albumMapper;
        this.songMapper = songMapper;
    }

    public Album create(AlbumCreateRequest request) {
        Album album = new Album();
        fillAlbum(album, request);

        albumMapper.insert(album);
        return albumMapper.selectById(album.getId());
    }

    public Album update(Long id, AlbumCreateRequest request) {
        Album album = albumMapper.selectById(id);
        if (album == null) {
            return null;
        }

        fillAlbum(album, request);
        albumMapper.updateById(album);
        return albumMapper.selectById(id);
    }

    public boolean delete(Long id) {
        Album album = albumMapper.selectById(id);
        if (album == null) {
            return false;
        }

        Long songCount = songMapper.selectCount(
                Wrappers.<Song>lambdaQuery().eq(Song::getAlbumId, id)
        );
        if (songCount > 0) {
            throw new BusinessException(
                    40901,
                    HttpStatus.CONFLICT.value(),
                    "专辑下面还有歌曲，不能删除"
            );
        }

        albumMapper.deleteById(id);
        return true;
    }

    public Album findById(Long id) {
        return albumMapper.selectById(id);
    }

    public PageResult<Album> findPage(long page, long size) {
        long safePage = Math.max(page, 1);
        long safeSize = Math.min(Math.max(size, 1), 100);

        Page<Album> result = albumMapper.selectPage(
                new Page<>(safePage, safeSize),
                Wrappers.<Album>lambdaQuery().orderByDesc(Album::getId)
        );
        return PageResult.of(result);
    }

    private void fillAlbum(Album album, AlbumCreateRequest request) {
        album.setTitle(request.getTitle());
        album.setReleaseDate(request.getReleaseDate());
        album.setCoverUrl(request.getCoverUrl());
        album.setDescription(request.getDescription());
    }
}
