package com.jaychou.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.BusinessException;
import com.jaychou.common.PageResult;
import com.jaychou.dto.SongCreateRequest;
import com.jaychou.entity.Song;
import com.jaychou.entity.Album;
import com.jaychou.mapper.AlbumMapper;
import com.jaychou.mapper.SongMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SongService {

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

        LambdaQueryWrapper<Song> wrapper = Wrappers.<Song>lambdaQuery()
                .orderByDesc(Song::getId);
        if (albumId != null) {
            wrapper.eq(Song::getAlbumId, albumId);
        }
        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        if (!normalizedKeyword.isEmpty()) {
            String searchKeyword = normalizedKeyword.toLowerCase(Locale.ROOT);
            List<Album> albums = albumMapper.selectList(null);
            Map<Long, Album> albumMap = albums.stream()
                    .collect(Collectors.toMap(Album::getId, Function.identity()));
            List<Song> matchedSongs = songMapper.selectList(null)
                    .stream()
                    .filter(song -> albumId == null || albumId.equals(song.getAlbumId()))
                    .filter(song -> contains(song.getTitle(), searchKeyword)
                            || matchesKeyword(albumMap.get(song.getAlbumId()), searchKeyword))
                    .sorted((left, right) -> Long.compare(right.getId(), left.getId()))
                    .toList();
            return toFilteredPage(matchedSongs, safePage, safeSize);
        }

        Page<Song> result = songMapper.selectPage(
                new Page<>(safePage, safeSize),
                wrapper
        );
        return PageResult.of(result);
    }

    private PageResult<Song> toFilteredPage(List<Song> matchedSongs, long page, long size) {
        Page<Song> filteredPage = new Page<>(page, size);
        filteredPage.setTotal(matchedSongs.size());

        if (matchedSongs.isEmpty()
                || (page > 1 && page - 1 > Long.MAX_VALUE / size)) {
            filteredPage.setRecords(List.of());
            return PageResult.of(filteredPage);
        }

        long offset = (page - 1) * size;
        if (offset >= matchedSongs.size()) {
            filteredPage.setRecords(List.of());
            return PageResult.of(filteredPage);
        }

        int fromIndex = (int) offset;
        int toIndex = (int) Math.min((long) matchedSongs.size(), offset + size);
        filteredPage.setRecords(matchedSongs.subList(fromIndex, toIndex));
        return PageResult.of(filteredPage);
    }

    private boolean matchesKeyword(Album album, String keyword) {
        if (album == null) return false;
        return contains(album.getTitle(), keyword)
                || (album.getReleaseDate() != null
                && String.valueOf(album.getReleaseDate()).contains(keyword));
    }

    private boolean contains(String value, String keyword) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(keyword);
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
