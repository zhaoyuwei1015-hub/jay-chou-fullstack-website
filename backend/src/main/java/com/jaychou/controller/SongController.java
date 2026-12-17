package com.jaychou.controller;

import com.jaychou.common.PageResult;
import com.jaychou.common.Result;
import com.jaychou.dto.SongCreateRequest;
import com.jaychou.entity.Song;
import com.jaychou.service.SongService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/songs")
public class SongController {

    private final SongService songService;

    public SongController(SongService songService) {
        this.songService = songService;
    }

    @PostMapping
    public Result<Song> create(@Valid @RequestBody SongCreateRequest request) {
        return Result.success(songService.create(request));
    }

    @GetMapping
    public Result<PageResult<Song>> list(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size,
            @RequestParam(required = false) Long albumId,
            @RequestParam(required = false) String keyword) {
        return Result.success(songService.findPage(page, size, albumId, keyword));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Result<Song>> findById(@PathVariable Long id) {
        Song song = songService.findById(id);
        if (song == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "歌曲不存在"));
        }
        return ResponseEntity.ok(Result.success(song));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Result<Song>> update(@PathVariable Long id,
                                               @Valid @RequestBody SongCreateRequest request) {
        Song song = songService.update(id, request);
        if (song == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "歌曲不存在"));
        }
        return ResponseEntity.ok(Result.success(song));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Result<Void>> delete(@PathVariable Long id) {
        if (!songService.delete(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "歌曲不存在"));
        }
        return ResponseEntity.ok(Result.success(null));
    }
}
