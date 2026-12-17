package com.jaychou.service;

import com.jaychou.entity.User;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtServiceTest {

    private static final String SECRET =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    @Test
    void canCreateAndParseToken() {
        User user = new User();
        user.setId(7L);
        user.setUsername("jay");
        user.setRole("USER");

        JwtService jwtService = new JwtService(SECRET, 7200);
        String token = jwtService.createToken(user);
        Claims claims = jwtService.parse(token);

        assertEquals("jay", claims.getSubject());
        assertEquals(7, claims.get("uid", Integer.class));
        assertEquals("USER", claims.get("role", String.class));
    }

    @Test
    void rejectsSecretShorterThan32Bytes() {
        assertThrows(
                IllegalStateException.class,
                () -> new JwtService("too-short", 7200)
        );
    }
}
