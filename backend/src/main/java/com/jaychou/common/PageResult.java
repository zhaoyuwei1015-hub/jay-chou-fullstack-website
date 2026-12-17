package com.jaychou.common;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;

import java.util.List;

public class PageResult<T> {

    private List<T> records;
    private long total;
    private long page;
    private long size;
    private long pages;

    public static <T> PageResult<T> of(Page<T> source) {
        PageResult<T> result = new PageResult<>();
        result.records = source.getRecords();
        result.total = source.getTotal();
        result.page = source.getCurrent();
        result.size = source.getSize();
        result.pages = source.getPages();
        return result;
    }

    public List<T> getRecords() {
        return records;
    }

    public long getTotal() {
        return total;
    }

    public long getPage() {
        return page;
    }

    public long getSize() {
        return size;
    }

    public long getPages() {
        return pages;
    }
}
