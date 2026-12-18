package com.jaychou.service;

import com.jaychou.common.PageResult;
import com.jaychou.entity.Album;
import com.jaychou.entity.Song;
import com.jaychou.mapper.AlbumMapper;
import com.jaychou.mapper.SongMapper;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SongServiceTest {

    @Test
    void keywordSearchDoesNotMatchAlbumDescription() {
        SongMapper songMapper = mock(SongMapper.class);
        AlbumMapper albumMapper = mock(AlbumMapper.class);

        Album album = album(
                7L,
                "依然范特西",
                LocalDate.of(2006, 9, 5),
                "简介中提到了《菊花台》，但这不代表整张专辑都应命中"
        );
        Song chrysanthemum = song(1L, "菊花台", 7L);
        Song huoYuanJia = song(2L, "霍元甲", 7L);

        when(albumMapper.selectList(any())).thenReturn(List.of(album));
        when(songMapper.selectList(any())).thenReturn(List.of(chrysanthemum, huoYuanJia));

        SongService service = new SongService(songMapper, albumMapper);
        PageResult<Song> result = service.findPage(1, 50, null, "菊花");

        assertEquals(1, result.getTotal());
        assertEquals(List.of("菊花台"), result.getRecords().stream().map(Song::getTitle).toList());
    }

    @Test
    void keywordSearchStillMatchesAlbumTitleAndReleaseYear() {
        SongMapper songMapper = mock(SongMapper.class);
        AlbumMapper albumMapper = mock(AlbumMapper.class);

        Album album = album(
                7L,
                "依然范特西",
                LocalDate.of(2006, 9, 5),
                "发行于 2006 年"
        );
        Song chrysanthemum = song(1L, "菊花台", 7L);
        Song huoYuanJia = song(2L, "霍元甲", 7L);
        Song anotherSong = song(3L, "晴天", 8L);
        Album anotherAlbum = album(
                8L,
                "叶惠美",
                LocalDate.of(2003, 7, 31),
                "另一张专辑"
        );

        when(albumMapper.selectList(any())).thenReturn(List.of(album, anotherAlbum));
        when(songMapper.selectList(any())).thenReturn(List.of(chrysanthemum, huoYuanJia, anotherSong));

        SongService service = new SongService(songMapper, albumMapper);

        PageResult<Song> byAlbumTitle = service.findPage(1, 50, null, "依然范特西");
        assertEquals(2, byAlbumTitle.getTotal());
        assertEquals(
                List.of("霍元甲", "菊花台"),
                byAlbumTitle.getRecords().stream().map(Song::getTitle).toList()
        );

        PageResult<Song> byReleaseYear = service.findPage(1, 50, null, "2006");
        assertEquals(2, byReleaseYear.getTotal());
        assertEquals(
                List.of("霍元甲", "菊花台"),
                byReleaseYear.getRecords().stream().map(Song::getTitle).toList()
        );
    }

    @Test
    void keywordSearchWithHugePageReturnsEmptyPageInsteadOfFailing() {
        SongMapper songMapper = mock(SongMapper.class);
        AlbumMapper albumMapper = mock(AlbumMapper.class);

        Album album = album(
                7L,
                "依然范特西",
                LocalDate.of(2006, 9, 5),
                "专辑简介"
        );
        Song chrysanthemum = song(1L, "菊花台", 7L);

        when(albumMapper.selectList(any())).thenReturn(List.of(album));
        when(songMapper.selectList(any())).thenReturn(List.of(chrysanthemum));

        SongService service = new SongService(songMapper, albumMapper);
        PageResult<Song> result = service.findPage(Long.MAX_VALUE, 50, null, "菊花");

        assertEquals(1, result.getTotal());
        assertEquals(Long.MAX_VALUE, result.getPage());
        assertEquals(List.of(), result.getRecords());
    }

    private Album album(Long id, String title, LocalDate releaseDate, String description) {
        Album album = new Album();
        album.setId(id);
        album.setTitle(title);
        album.setReleaseDate(releaseDate);
        album.setDescription(description);
        return album;
    }

    private Song song(Long id, String title, Long albumId) {
        Song song = new Song();
        song.setId(id);
        song.setTitle(title);
        song.setAlbumId(albumId);
        return song;
    }
}
