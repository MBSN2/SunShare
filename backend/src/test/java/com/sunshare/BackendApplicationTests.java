package com.sunshare;

import com.sunshare.auth.AuthService;
import com.sunshare.auth.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
@ActiveProfiles("test")
class BackendApplicationTests {

    @Autowired
    private AuthService authService;

    @Test
    void contextLoads() {
    }

    @Test
    void registerAndLoginReturnsJwtToken() {
        authService.register("Test User", "testuser@example.com", "Secret@123", Role.PROSUMER);
        String token = authService.login("testuser@example.com", "Secret@123");
        assertNotNull(token);
        assertFalse(token.isBlank());
    }
}
