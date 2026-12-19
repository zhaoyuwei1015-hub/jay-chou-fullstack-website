package com.jaychou.service;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.BusinessException;
import com.jaychou.common.PageResult;
import com.jaychou.dto.SongCreateRequest;
import com.jaychou.entity.Album;
import com.jaychou.entity.Song;
import com.jaychou.mapper.AlbumMapper;
import com.jaychou.mapper.SongMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SongService {

    private static final long MAX_DATABASE_PAGE = 10_000;

    private final SongMapper songMapper;
    private final AlbumMapper albumMapper;

    public SongService(SongMapper songMapper, AlbumMapper albumMapper) {
        this.songMapper = songMapper;
        this.albumMapper = albumMapper;
    }

    public Song create(SongCreateRequest request) {
        Song song = new Song();
        fillSong(song, request);

        songMapper.insert(song);

        return songMapper.selectById(song.getId());
    }

    public Song update(Long id, SongCreateRequest request) {
        Song song = songMapper.selectById(id);
        if (song == null) {
            return null;
        }

        fillSong(song, request);
        songMapper.updateById(song);
        return songMapper.selectById(id);
    }

    public boolean delete(Long id) {
        return songMapper.deleteById(id) > 0;
    }

    public Song findById(Long id) {
        return songMapper.selectById(id);
    }

    public PageResult<Song> findPage(
            long page,
            long size,
            Long albumId,
            String keyword
    ) {

        long safePage = Math.max(page, 1);
        long safeSize = Math.min(Math.max(size, 1), 100);

        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        String searchKeyword = normalizedKeyword.isEmpty() ? null : normalizedKeyword;

        // 超深分页不把巨大 offset 传给 MySQL；只查总数并返回空页，
        // 既保持分页结构稳定，也避免 OFFSET 扫描大量无效数据。
        if (safePage > MAX_DATABASE_PAGE) {
            Page<Song> emptyPage = new Page<>(safePage, safeSize);
            emptyPage.setTotal(songMapper.countSearch(albumId, searchKeyword));
            emptyPage.setRecords(List.of());
            return PageResult.of(emptyPage);
        }

        Page<Song> result = songMapper.selectSearchPage(
                new Page<>(safePage, safeSize),
                albumId,
                searchKeyword
        );
        return PageResult.of(result);
    }

    private void fillSong(Song song, SongCreateRequest request) {
        ensureAlbumExists(request.getAlbumId());
        song.setTitle(request.getTitle());
        song.setAlbumId(request.getAlbumId());
        song.setDurationSeconds(
                request.getDurationSeconds() == null ? 0 : request.getDurationSeconds()
        );
    }

    private void ensureAlbumExists(Long albumId) {
        if (albumMapper.selectById(albumId) == null) {
            throw new BusinessException(
                    40002,
                    HttpStatus.BAD_REQUEST.value(),
                    "专辑不存在，请先创建专辑"
            );
        }
    }
}
