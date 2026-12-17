package com.jaychou.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class AlbumCreateRequest {

    @NotBlank(message = "专辑名不能为空")
    @Size(max = 100, message = "专辑名最多 100 个字")
    private String title;

    private LocalDate releaseDate;

    @Size(max = 500, message = "封面地址最多 500 个字符")
    private String coverUrl;

    @Size(max = 500, message = "简介最多 500 个字")
    private String description;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public LocalDate getReleaseDate() {
        return releaseDate;
    }

    public void setReleaseDate(LocalDate releaseDate) {
        this.releaseDate = releaseDate;
    }

    public String getCoverUrl() {
        return coverUrl;
    }

    public void setCoverUrl(String coverUrl) {
        this.coverUrl = coverUrl;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
