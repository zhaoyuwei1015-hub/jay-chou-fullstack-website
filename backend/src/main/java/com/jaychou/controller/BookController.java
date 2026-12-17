package com.jaychou.controller;

import com.jaychou.common.PageResult;
import com.jaychou.common.Result;
import com.jaychou.dto.BookCreateRequest;
import com.jaychou.entity.Book;
import com.jaychou.service.BookService;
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
@RequestMapping("/api/books")
public class BookController {

    private final BookService bookService;

    public BookController(BookService bookService) {
        this.bookService = bookService;
    }

    @PostMapping
    public Result<Book> create(@Valid @RequestBody BookCreateRequest request) {
        return Result.success(bookService.create(request));
    }

    @GetMapping
    public Result<PageResult<Book>> list(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return Result.success(bookService.findPage(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Result<Book>> findById(@PathVariable Long id) {
        Book book = bookService.findById(id);
        if (book == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "书籍不存在"));
        }
        return ResponseEntity.ok(Result.success(book));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Result<Book>> update(@PathVariable Long id,
                                               @Valid @RequestBody BookCreateRequest request) {
        Book book = bookService.update(id, request);
        if (book == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "书籍不存在"));
        }
        return ResponseEntity.ok(Result.success(book));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Result<Void>> delete(@PathVariable Long id) {
        if (!bookService.delete(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "书籍不存在"));
        }
        return ResponseEntity.ok(Result.success(null));
    }
}
