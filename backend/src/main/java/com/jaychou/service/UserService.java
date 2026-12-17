package com.jaychou.service;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.jaychou.common.BusinessException;
import com.jaychou.dto.LoginRequest;
import com.jaychou.dto.LoginResponse;
import com.jaychou.dto.RegisterRequest;
import com.jaychou.dto.UserResponse;
import com.jaychou.entity.User;
import com.jaychou.mapper.UserMapper;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
public class UserService {

    private static final String DEFAULT_ROLE = "USER";
    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(UserMapper userMapper,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public UserResponse register(RegisterRequest request) {
        String username = request.getUsername().trim();

        if (isTooLongForBcrypt(request.getPassword())) {
            throw new BusinessException(
                    40002,
                    HttpStatus.BAD_REQUEST.value(),
                    "密码太长，请控制在 72 个字节以内（中文大约 24 个字）"
            );
        }

        if (findByUsername(username) != null) {
            throw new BusinessException(
                    40902,
                    HttpStatus.CONFLICT.value(),
                    "用户名已被占用"
            );
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setNickname(normalizeNickname(request.getNickname()));
        user.setRole(DEFAULT_ROLE);

        try {
            userMapper.insert(user);
        } catch (DuplicateKeyException e) {
            // 并发注册时由数据库唯一约束兜底。
            throw new BusinessException(
                    40902,
                    HttpStatus.CONFLICT.value(),
                    "用户名已被占用"
            );
        }

        return UserResponse.from(userMapper.selectById(user.getId()));
    }

    public LoginResponse login(LoginRequest request) {
        User user = findByUsername(request.getUsername().trim());

        if (user == null
                || isTooLongForBcrypt(request.getPassword())
                || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BusinessException(
                    40101,
                    HttpStatus.UNAUTHORIZED.value(),
                    "用户名或密码不正确"
            );
        }

        String token = jwtService.createToken(user);
        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                UserResponse.from(user)
        );
    }

    public UserResponse findPublicByUsername(String username) {
        User user = findByUsername(username);
        return user == null ? null : UserResponse.from(user);
    }

    public User findByUsername(String username) {
        return userMapper.selectOne(
                Wrappers.<User>lambdaQuery().eq(User::getUsername, username)
        );
    }

    private String normalizeNickname(String nickname) {
        if (nickname == null || nickname.isBlank()) {
            return null;
        }
        return nickname.trim();
    }

    // BCrypt 最多处理 72 字节；UTF-8 下一个汉字通常占 3 字节。
    private boolean isTooLongForBcrypt(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES;
    }
}
