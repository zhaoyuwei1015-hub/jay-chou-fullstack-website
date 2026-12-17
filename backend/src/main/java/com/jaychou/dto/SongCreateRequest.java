package com.jaychou.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class SongCreateRequest {

    @NotBlank(message = "歌名不能为空")
    @Size(max = 50, message = "歌名最多 50 个字")
    private String title;

    @NotNull(message = "专辑编号不能为空")
    @Min(value = 1, message = "专辑编号必须大于 0")
    private Long albumId;

    @Min(value = 0, message = "时长不能为负数")
    private Integer durationSeconds;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public Long getAlbumId() {
        return albumId;
    }

    public void setAlbumId(Long albumId) {
        this.albumId = albumId;
    }

    public Integer getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Integer durationSeconds) {
        this.durationSeconds = durationSeconds;
    }
}
