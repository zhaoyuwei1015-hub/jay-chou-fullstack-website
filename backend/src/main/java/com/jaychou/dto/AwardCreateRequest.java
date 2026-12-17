package com.jaychou.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class AwardCreateRequest {

    @NotNull(message = "获奖年份不能为空")
    @Min(value = 1990, message = "获奖年份不能早于 1990 年")
    @Max(value = 2100, message = "获奖年份不能晚于 2100 年")
    private Integer awardYear;

    @NotBlank(message = "颁奖典礼不能为空")
    @Size(max = 200, message = "颁奖典礼最多 200 个字")
    private String ceremony;

    @NotBlank(message = "奖项类别不能为空")
    @Size(max = 200, message = "奖项类别最多 200 个字")
    private String category;

    @Size(max = 200, message = "获奖作品最多 200 个字")
    private String workTitle;

    @Size(max = 500, message = "说明最多 500 个字")
    private String description;

    public Integer getAwardYear() {
        return awardYear;
    }

    public void setAwardYear(Integer awardYear) {
        this.awardYear = awardYear;
    }

    public String getCeremony() {
        return ceremony;
    }

    public void setCeremony(String ceremony) {
        this.ceremony = ceremony;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getWorkTitle() {
        return workTitle;
    }

    public void setWorkTitle(String workTitle) {
        this.workTitle = workTitle;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
