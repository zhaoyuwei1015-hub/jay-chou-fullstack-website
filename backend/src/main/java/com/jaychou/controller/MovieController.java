package com.jaychou.controller;

import com.jaychou.common.PageResult;
import com.jaychou.common.Result;
import com.jaychou.dto.MovieCreateRequest;
import com.jaychou.entity.Movie;
import com.jaychou.service.MovieService;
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
@RequestMapping("/api/movies")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    @PostMapping
    public Result<Movie> create(@Valid @RequestBody MovieCreateRequest request) {
        return Result.success(movieService.create(request));
    }

    @GetMapping
    public Result<PageResult<Movie>> list(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return Result.success(movieService.findPage(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Result<Movie>> findById(@PathVariable Long id) {
        Movie movie = movieService.findById(id);
        if (movie == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "电影不存在"));
        }
        return ResponseEntity.ok(Result.success(movie));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Result<Movie>> update(@PathVariable Long id,
                                                @Valid @RequestBody MovieCreateRequest request) {
        Movie movie = movieService.update(id, request);
        if (movie == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "电影不存在"));
        }
        return ResponseEntity.ok(Result.success(movie));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Result<Void>> delete(@PathVariable Long id) {
        if (!movieService.delete(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "电影不存在"));
        }
        return ResponseEntity.ok(Result.success(null));
    }
}
