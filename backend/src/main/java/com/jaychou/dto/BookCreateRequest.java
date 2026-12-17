package com.jaychou.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class BookCreateRequest {

    @NotBlank(message = "书名不能为空")
    @Size(max = 200, message = "书名最多 200 个字")
    private String title;

    @NotBlank(message = "作者不能为空")
    @Size(max = 100, message = "作者最多 100 个字")
    private String author;

    private LocalDate publishDate;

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

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public LocalDate getPublishDate() {
        return publishDate;
    }

    public void setPublishDate(LocalDate publishDate) {
        this.publishDate = publishDate;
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
