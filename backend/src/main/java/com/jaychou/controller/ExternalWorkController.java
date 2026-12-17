package com.jaychou.controller;

import com.jaychou.common.PageResult;
import com.jaychou.common.Result;
import com.jaychou.dto.ExternalWorkCreateRequest;
import com.jaychou.entity.ExternalWork;
import com.jaychou.service.ExternalWorkService;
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
@RequestMapping("/api/external-works")
public class ExternalWorkController {

    private final ExternalWorkService externalWorkService;

    public ExternalWorkController(ExternalWorkService externalWorkService) {
        this.externalWorkService = externalWorkService;
    }

    @PostMapping
    public Result<ExternalWork> create(@Valid @RequestBody ExternalWorkCreateRequest request) {
        return Result.success(externalWorkService.create(request));
    }

    @GetMapping
    public Result<PageResult<ExternalWork>> list(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return Result.success(externalWorkService.findPage(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Result<ExternalWork>> findById(@PathVariable Long id) {
        ExternalWork work = externalWorkService.findById(id);
        if (work == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "合作创作记录不存在"));
        }
        return ResponseEntity.ok(Result.success(work));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Result<ExternalWork>> update(
            @PathVariable Long id,
            @Valid @RequestBody ExternalWorkCreateRequest request) {
        ExternalWork work = externalWorkService.update(id, request);
        if (work == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "合作创作记录不存在"));
        }
        return ResponseEntity.ok(Result.success(work));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Result<Void>> delete(@PathVariable Long id) {
        if (!externalWorkService.delete(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "合作创作记录不存在"));
        }
        return ResponseEntity.ok(Result.success(null));
    }
}
