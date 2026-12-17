package com.jaychou.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.PageResult;
import com.jaychou.dto.ExternalWorkCreateRequest;
import com.jaychou.entity.ExternalWork;
import com.jaychou.mapper.ExternalWorkMapper;
import org.springframework.stereotype.Service;

@Service
public class ExternalWorkService {

    private final ExternalWorkMapper externalWorkMapper;

    public ExternalWorkService(ExternalWorkMapper externalWorkMapper) {
        this.externalWorkMapper = externalWorkMapper;
    }

    public ExternalWork create(ExternalWorkCreateRequest request) {
        ExternalWork work = new ExternalWork();
        fillWork(work, request);
        externalWorkMapper.insert(work);
        return externalWorkMapper.selectById(work.getId());
    }

    public ExternalWork update(Long id, ExternalWorkCreateRequest request) {
        ExternalWork work = externalWorkMapper.selectById(id);
        if (work == null) {
            return null;
        }
        fillWork(work, request);
        externalWorkMapper.updateById(work);
        return externalWorkMapper.selectById(id);
    }

    public boolean delete(Long id) {
        return externalWorkMapper.deleteById(id) > 0;
    }

    public ExternalWork findById(Long id) {
        return externalWorkMapper.selectById(id);
    }

    public PageResult<ExternalWork> findPage(long page, long size) {
        long safePage = Math.max(page, 1);
        long safeSize = Math.min(Math.max(size, 1), 100);
        Page<ExternalWork> result = externalWorkMapper.selectPage(
                new Page<>(safePage, safeSize),
                Wrappers.<ExternalWork>lambdaQuery()
                        .orderByDesc(ExternalWork::getReleaseYear)
                        .orderByDesc(ExternalWork::getId)
        );
        return PageResult.of(result);
    }

    private void fillWork(ExternalWork work, ExternalWorkCreateRequest request) {
        work.setTitle(request.getTitle());
        work.setArtist(request.getArtist());
        work.setRoles(request.getRoles());
        work.setReleaseYear(request.getReleaseYear());
        work.setDescription(request.getDescription());
    }
}
