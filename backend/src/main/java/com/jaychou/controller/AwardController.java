package com.jaychou.controller;

import com.jaychou.common.PageResult;
import com.jaychou.common.Result;
import com.jaychou.dto.AwardCreateRequest;
import com.jaychou.entity.Award;
import com.jaychou.service.AwardService;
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
@RequestMapping("/api/awards")
public class AwardController {

    private final AwardService awardService;

    public AwardController(AwardService awardService) {
        this.awardService = awardService;
    }

    @PostMapping
    public Result<Award> create(@Valid @RequestBody AwardCreateRequest request) {
        return Result.success(awardService.create(request));
    }

    @GetMapping
    public Result<PageResult<Award>> list(
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "10") long size) {
        return Result.success(awardService.findPage(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Result<Award>> findById(@PathVariable Long id) {
        Award award = awardService.findById(id);
        if (award == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "奖项记录不存在"));
        }
        return ResponseEntity.ok(Result.success(award));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Result<Award>> update(
            @PathVariable Long id,
            @Valid @RequestBody AwardCreateRequest request) {
        Award award = awardService.update(id, request);
        if (award == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "奖项记录不存在"));
        }
        return ResponseEntity.ok(Result.success(award));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Result<Void>> delete(@PathVariable Long id) {
        if (!awardService.delete(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Result.error(40401, "奖项记录不存在"));
        }
        return ResponseEntity.ok(Result.success(null));
    }
}
