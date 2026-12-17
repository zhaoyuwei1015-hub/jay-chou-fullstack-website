package com.jaychou.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.PageResult;
import com.jaychou.dto.MovieCreateRequest;
import com.jaychou.entity.Movie;
import com.jaychou.mapper.MovieMapper;
import org.springframework.stereotype.Service;

@Service
public class MovieService {

    private final MovieMapper movieMapper;

    public MovieService(MovieMapper movieMapper) {
        this.movieMapper = movieMapper;
    }

    public Movie create(MovieCreateRequest request) {
        Movie movie = new Movie();
        fillMovie(movie, request);

        movieMapper.insert(movie);
        return movieMapper.selectById(movie.getId());
    }

    public Movie update(Long id, MovieCreateRequest request) {
        Movie movie = movieMapper.selectById(id);
        if (movie == null) {
            return null;
        }

        fillMovie(movie, request);
        movieMapper.updateById(movie);
        return movieMapper.selectById(id);
    }

    public boolean delete(Long id) {
        return movieMapper.deleteById(id) > 0;
    }

    public Movie findById(Long id) {
        return movieMapper.selectById(id);
    }

    public PageResult<Movie> findPage(long page, long size) {
        long safePage = Math.max(page, 1);
        long safeSize = Math.min(Math.max(size, 1), 100);

        Page<Movie> result = movieMapper.selectPage(
                new Page<>(safePage, safeSize),
                Wrappers.<Movie>lambdaQuery().orderByDesc(Movie::getId)
        );
        return PageResult.of(result);
    }

    private void fillMovie(Movie movie, MovieCreateRequest request) {
        movie.setTitle(request.getTitle());
        movie.setDirector(request.getDirector());
        movie.setReleaseDate(request.getReleaseDate());
        movie.setDurationMinutes(request.getDurationMinutes());
        movie.setPosterUrl(request.getPosterUrl());
        movie.setDescription(request.getDescription());
    }
}
