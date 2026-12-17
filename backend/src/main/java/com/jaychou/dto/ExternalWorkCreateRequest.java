package com.jaychou.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ExternalWorkCreateRequest {

    @NotBlank(message = "歌曲名不能为空")
    @Size(max = 100, message = "歌曲名最多 100 个字")
    private String title;

    @NotBlank(message = "演唱者不能为空")
    @Size(max = 100, message = "演唱者最多 100 个字")
    private String artist;

    @NotBlank(message = "参与角色不能为空")
    @Size(max = 100, message = "参与角色最多 100 个字")
    private String roles;

    @Min(value = 1980, message = "发行年份不能早于 1980 年")
    @Max(value = 2100, message = "发行年份不能晚于 2100 年")
    private Integer releaseYear;

    @Size(max = 500, message = "说明最多 500 个字")
    private String description;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getArtist() {
        return artist;
    }

    public void setArtist(String artist) {
        this.artist = artist;
    }

    public String getRoles() {
        return roles;
    }

    public void setRoles(String roles) {
        this.roles = roles;
    }

    public Integer getReleaseYear() {
        return releaseYear;
    }

    public void setReleaseYear(Integer releaseYear) {
        this.releaseYear = releaseYear;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
