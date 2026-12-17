package com.jaychou.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class MovieCreateRequest {

    @NotBlank(message = "电影名不能为空")
    @Size(max = 100, message = "电影名最多 100 个字")
    private String title;

    @Size(max = 50, message = "导演最多 50 个字")
    private String director;

    private LocalDate releaseDate;

    @Min(value = 1, message = "片长至少 1 分钟")
    @Max(value = 1000, message = "片长不能超过 1000 分钟")
    private Integer durationMinutes;

    @Size(max = 500, message = "海报地址最多 500 个字符")
    private String posterUrl;

    @Size(max = 500, message = "简介最多 500 个字")
    private String description;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDirector() {
        return director;
    }

    public void setDirector(String director) {
        this.director = director;
    }

    public LocalDate getReleaseDate() {
        return releaseDate;
    }

    public void setReleaseDate(LocalDate releaseDate) {
        this.releaseDate = releaseDate;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public String getPosterUrl() {
        return posterUrl;
    }

    public void setPosterUrl(String posterUrl) {
        this.posterUrl = posterUrl;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
