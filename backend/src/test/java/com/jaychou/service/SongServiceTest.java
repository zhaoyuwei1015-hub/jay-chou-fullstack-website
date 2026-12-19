package com.jaychou.service;

import com.jaychou.common.PageResult;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.entity.Song;
import com.jaychou.mapper.AlbumMapper;
import com.jaychou.mapper.SongMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SongServiceTest {

    @Test
    void keywordSearchDelegatesFilteringAndPaginationToDatabase() {
        SongMapper songMapper = mock(SongMapper.class);
        AlbumMapper albumMapper = mock(AlbumMapper.class);

        Song chrysanthemum = song(1L, "菊花台", 7L);
        Page<Song> databasePage = new Page<>(1, 50, 1);
        databasePage.setRecords(List.of(chrysanthemum));
        when(songMapper.selectSearchPage(any(Page.class), isNull(), eq("菊花")))
                .thenReturn(databasePage);

        SongService service = new SongService(songMapper, albumMapper);
        PageResult<Song> result = service.findPage(1, 50, null, " 菊花 ");

        assertEquals(1, result.getTotal());
        assertEquals(List.of("菊花台"), result.getRecords().stream().map(Song::getTitle).toList());

        ArgumentCaptor<Page<Song>> pageCaptor = ArgumentCaptor.forClass(Page.class);
        verify(songMapper).selectSearchPage(pageCaptor.capture(), isNull(), eq("菊花"));
        assertEquals(1, pageCaptor.getValue().getCurrent());
        assertEquals(50, pageCaptor.getValue().getSize());
        verify(songMapper, never()).selectList(any());
    }

    @Test
    void normalizesFiltersAndCapsPageSizeBeforeQueryingDatabase() {
        SongMapper songMapper = mock(SongMapper.class);
        AlbumMapper albumMapper = mock(AlbumMapper.class);

        Page<Song> databasePage = new Page<>(1, 100);
        databasePage.setRecords(List.of());
        when(songMapper.selectSearchPage(any(Page.class), eq(7L), isNull()))
                .thenReturn(databasePage);

        SongService service = new SongService(songMapper, albumMapper);
        service.findPage(-5, 1_000, 7L, "   ");

        ArgumentCaptor<Page<Song>> pageCaptor = ArgumentCaptor.forClass(Page.class);
        verify(songMapper).selectSearchPage(pageCaptor.capture(), eq(7L), isNull());
        assertEquals(1, pageCaptor.getValue().getCurrent());
        assertEquals(100, pageCaptor.getValue().getSize());
    }

    @Test
    void hugePageUsesCountOnlyAndDoesNotSendDeepOffsetToDatabase() {
        SongMapper songMapper = mock(SongMapper.class);
        AlbumMapper albumMapper = mock(AlbumMapper.class);
        when(songMapper.countSearch(isNull(), eq("菊花"))).thenReturn(1L);

        SongService service = new SongService(songMapper, albumMapper);
        PageResult<Song> result = service.findPage(Long.MAX_VALUE, 50, null, "菊花");

        assertEquals(1, result.getTotal());
        assertEquals(Long.MAX_VALUE, result.getPage());
        assertEquals(List.of(), result.getRecords());
        verify(songMapper).countSearch(isNull(), eq("菊花"));
        verify(songMapper, never()).selectSearchPage(any(), any(), any());
    }

    private Song song(Long id, String title, Long albumId) {
        Song song = new Song();
        song.setId(id);
        song.setTitle(title);
        song.setAlbumId(albumId);
        return song;
    }
}
