package com.jaychou.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.PageResult;
import com.jaychou.dto.BookCreateRequest;
import com.jaychou.entity.Book;
import com.jaychou.mapper.BookMapper;
import org.springframework.stereotype.Service;

@Service
public class BookService {

    private final BookMapper bookMapper;

    public BookService(BookMapper bookMapper) {
        this.bookMapper = bookMapper;
    }

    public Book create(BookCreateRequest request) {
        Book book = new Book();
        fillBook(book, request);

        bookMapper.insert(book);
        return bookMapper.selectById(book.getId());
    }

    public Book update(Long id, BookCreateRequest request) {
        Book book = bookMapper.selectById(id);
        if (book == null) {
            return null;
        }

        fillBook(book, request);
        bookMapper.updateById(book);
        return bookMapper.selectById(id);
    }

    public boolean delete(Long id) {
        return bookMapper.deleteById(id) > 0;
    }

    public Book findById(Long id) {
        return bookMapper.selectById(id);
    }

    public PageResult<Book> findPage(long page, long size) {
        long safePage = Math.max(page, 1);
        long safeSize = Math.min(Math.max(size, 1), 100);

        Page<Book> result = bookMapper.selectPage(
                new Page<>(safePage, safeSize),
                Wrappers.<Book>lambdaQuery().orderByDesc(Book::getId)
        );
        return PageResult.of(result);
    }

    private void fillBook(Book book, BookCreateRequest request) {
        book.setTitle(request.getTitle());
        book.setAuthor(request.getAuthor());
        book.setPublishDate(request.getPublishDate());
        book.setCoverUrl(request.getCoverUrl());
        book.setDescription(request.getDescription());
    }
}
