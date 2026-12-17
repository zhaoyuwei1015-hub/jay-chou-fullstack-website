package com.jaychou.controller;

import com.jaychou.common.Result;
import com.jaychou.dto.AiChatRequest;
import com.jaychou.dto.AiChatResponse;
import com.jaychou.service.CozeService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final CozeService cozeService;

    public AiController(CozeService cozeService) {
        this.cozeService = cozeService;
    }

    @PostMapping("/chat")
    public Result<AiChatResponse> chat(
            @Valid @RequestBody AiChatRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest
    ) {
        String requester = isLoggedIn(authentication)
                ? "user:" + authentication.getName()
                : "guest:" + httpRequest.getRemoteAddr();
        return Result.success(cozeService.chat(request, requester));
    }

    private boolean isLoggedIn(Authentication authentication) {
        return authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken);
    }
}
