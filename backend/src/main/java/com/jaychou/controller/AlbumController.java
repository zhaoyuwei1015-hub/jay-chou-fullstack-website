package com.jaychou.controller;

import com.jaychou.common.PageResult;
import com.jaychou.common.Result;
import com.jaychou.dto.AlbumCreateRequest;
import com.jaychou.entity.Album;
import com.jaychou.service.AlbumService;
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
@RequestMapping("/api/albums")
public class AlbumController {

    private final AlbumService albumService;

    public AlbumController(AlbumService albumService) {
        this.albumService = albumService;
    }

    @PostMapping
    public Result<Album> create(@Valid @RequestBody AlbumCreateRequest request) {
        return Result.success(albumService.create(request));
    }

    @GetMapping
    public Result<PageResult<Album>> list(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return Result.success(albumService.findPage(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Result<Album>> findById(@PathVariable Long id) {
        Album album = albumService.findById(id);
        if (album == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "专辑不存在"));
        }
        return ResponseEntity.ok(Result.success(album));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Result<Album>> update(@PathVariable Long id,
                                                @Valid @RequestBody AlbumCreateRequest request) {
        Album album = albumService.update(id, request);
        if (album == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "专辑不存在"));
        }
        return ResponseEntity.ok(Result.success(album));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Result<Void>> delete(@PathVariable Long id) {
        if (!albumService.delete(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "专辑不存在"));
        }
        return ResponseEntity.ok(Result.success(null));
    }
}
