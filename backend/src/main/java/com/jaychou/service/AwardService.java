package com.jaychou.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.jaychou.common.PageResult;
import com.jaychou.dto.AwardCreateRequest;
import com.jaychou.entity.Award;
import com.jaychou.mapper.AwardMapper;
import org.springframework.stereotype.Service;

@Service
public class AwardService {

    private final AwardMapper awardMapper;

    public AwardService(AwardMapper awardMapper) {
        this.awardMapper = awardMapper;
    }

    public Award create(AwardCreateRequest request) {
        Award award = new Award();
        fillAward(award, request);
        awardMapper.insert(award);
        return awardMapper.selectById(award.getId());
    }

    public Award update(Long id, AwardCreateRequest request) {
        Award award = awardMapper.selectById(id);
        if (award == null) {
            return null;
        }
        fillAward(award, request);
        awardMapper.updateById(award);
        return awardMapper.selectById(id);
    }

    public boolean delete(Long id) {
        return awardMapper.deleteById(id) > 0;
    }

    public Award findById(Long id) {
        return awardMapper.selectById(id);
    }

    public PageResult<Award> findPage(long page, long size) {
        long safePage = Math.max(page, 1);
        long safeSize = Math.min(Math.max(size, 1), 100);
        Page<Award> result = awardMapper.selectPage(
                new Page<>(safePage, safeSize),
                Wrappers.<Award>lambdaQuery()
                        .orderByDesc(Award::getAwardYear)
                        .orderByDesc(Award::getId)
        );
        return PageResult.of(result);
    }

    private void fillAward(Award award, AwardCreateRequest request) {
        award.setAwardYear(request.getAwardYear());
        award.setCeremony(request.getCeremony());
        award.setCategory(request.getCategory());
        award.setWorkTitle(request.getWorkTitle());
        award.setDescription(request.getDescription());
    }
}
