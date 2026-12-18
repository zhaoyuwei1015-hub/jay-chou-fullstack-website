package com.jaychou.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jaychou.common.BusinessException;
import com.jaychou.config.CozeProperties;
import com.jaychou.dto.AiChatRequest;
import com.jaychou.dto.AiChatResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.HexFormat;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class CozeService {

    private static final Logger log = LoggerFactory.getLogger(CozeService.class);

    private final RestClient restClient;
    private final CozeProperties properties;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final Object rateLimitLock = new Object();
    private final Map<String, RateWindow> requesterRateWindows = new HashMap<>();
    private long globalRateMinute = -1;
    private int globalRateCount = 0;

    @Autowired
    public CozeService(
            RestClient cozeRestClient,
            CozeProperties properties,
            ObjectMapper objectMapper
    ) {
        this(cozeRestClient, properties, objectMapper, Clock.systemUTC());
    }

    CozeService(
            RestClient cozeRestClient,
            CozeProperties properties,
            ObjectMapper objectMapper,
            Clock clock
    ) {
        this.restClient = cozeRestClient;
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    public AiChatResponse chat(AiChatRequest request, String username) {
        ensureConfigured();
        checkRateLimit(username);

        String sessionId = StringUtils.hasText(request.getSessionId())
                ? request.getSessionId().trim()
                : UUID.randomUUID().toString();
        String message = buildUserMessage(
                request.getMessage().trim(),
                normalizeStyle(request.getStyle())
        );

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", properties.getProjectId().trim());
        payload.put("session_id", buildSiteSessionId(username, sessionId));
        payload.put("messages", List.of(Map.of(
                "role", "user",
                "content", message
        )));
        payload.put("stream", false);

        JsonNode response;
        try {
            response = restClient.post()
                    .uri(chatEndpoint())
                    .contentType(MediaType.APPLICATION_JSON)
                    .header(HttpHeaders.AUTHORIZATION, authorizationHeader())
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException e) {
            throw translateHttpError(e);
        } catch (ResourceAccessException e) {
            log.warn("连接阿 chou 部署站点失败：{}", e.getMessage());
            throw new BusinessException(50201, HttpStatus.BAD_GATEWAY.value(),
                    "暂时连不上阿 chou，请稍后再试");
        }

        String answer = extractAnswer(response);
        return new AiChatResponse(answer, sessionId, List.of());
    }

    private String extractAnswer(JsonNode response) {
        if (response == null || !response.isObject()) {
            log.warn("阿 chou 部署站点返回内容为空");
            throw providerUnavailable();
        }

        JsonNode error = response.path("error");
        if (error.isObject()) {
            logProviderError(error);
            throw providerUnavailable();
        }

        String answer = extractChoiceAnswer(response.path("choices"));
        if (!StringUtils.hasText(answer)) {
            answer = readContent(response.path("answer"));
        }
        if (!StringUtils.hasText(answer)) {
            answer = readContent(response.path("content"));
        }
        if (!StringUtils.hasText(answer)) {
            answer = readContent(response.path("data").path("answer"));
        }
        if (!StringUtils.hasText(answer)) {
            log.warn("阿 chou 部署站点没有返回可显示的 answer 或 choices 内容");
            throw providerUnavailable();
        }
        return answer.trim();
    }

    private String extractChoiceAnswer(JsonNode choices) {
        if (!choices.isArray()) {
            return "";
        }

        String answer = "";
        for (JsonNode choice : choices) {
            JsonNode message = choice.path("message");
            if (!"assistant".equals(message.path("role").asText())) {
                continue;
            }
            String finishReason = choice.path("finish_reason").asText("");
            if ("tool_calls".equals(finishReason)) {
                continue;
            }
            String content = readContent(message.path("content"));
            if (StringUtils.hasText(content)) {
                answer = content;
            }
        }
        return answer;
    }

    private String readContent(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return "";
        }
        if (node.isTextual()) {
            return node.asText();
        }
        if (node.isArray()) {
            StringBuilder content = new StringBuilder();
            for (JsonNode part : node) {
                String text = part.isTextual()
                        ? part.asText()
                        : part.path("text").asText("");
                if (StringUtils.hasText(text)) {
                    if (!content.isEmpty()) {
                        content.append('\n');
                    }
                    content.append(text.trim());
                }
            }
            return content.toString();
        }
        return "";
    }

    private void logProviderError(JsonNode error) {
        String message = error.path("message").asText("未知错误");
        String code = error.path("code").asText("无");
        log.warn("阿 chou 部署站点返回错误，code={}，message={}",
                code, abbreviate(message, 500));
    }

    private BusinessException translateHttpError(RestClientResponseException error) {
        int status = error.getStatusCode().value();
        JsonNode body = readErrorBody(error.getResponseBodyAsString());
        String providerMessage = body == null
                ? error.getResponseBodyAsString()
                : body.path("error").path("message").asText(
                        body.path("msg").asText(error.getResponseBodyAsString())
                );
        log.warn("阿 chou 部署站点返回 HTTP {}：{}",
                status, abbreviate(providerMessage, 500));

        if (status == HttpStatus.UNAUTHORIZED.value()
                || status == HttpStatus.FORBIDDEN.value()) {
            return new BusinessException(50301, HttpStatus.BAD_GATEWAY.value(),
                    "阿 chou 的部署授权无效，请联系管理员");
        }
        if (status == HttpStatus.TOO_MANY_REQUESTS.value()) {
            return new BusinessException(42901, HttpStatus.TOO_MANY_REQUESTS.value(),
                    "提问得有点快，缓一会儿再问吧");
        }
        return providerUnavailable();
    }

    private JsonNode readErrorBody(String body) {
        if (!StringUtils.hasText(body)) {
            return null;
        }
        try {
            return objectMapper.readTree(body);
        } catch (Exception e) {
            return null;
        }
    }

    private BusinessException providerUnavailable() {
        return new BusinessException(50201, HttpStatus.BAD_GATEWAY.value(),
                "阿 chou 暂时没有回答，请稍后再试");
    }

    private void ensureConfigured() {
        if (!StringUtils.hasText(properties.getSiteUrl())
                || !StringUtils.hasText(properties.getAccessToken())
                || !StringUtils.hasText(properties.getProjectId())) {
            log.error("阿 chou 尚未配置 COZE_SITE_URL、COZE_SITE_TOKEN 或 COZE_PROJECT_ID");
            throw new BusinessException(50301, HttpStatus.SERVICE_UNAVAILABLE.value(),
                    "阿 chou 还没有完成部署配置，请联系管理员");
        }
    }

    private URI chatEndpoint() {
        String siteUrl = properties.getSiteUrl().trim();
        if (siteUrl.endsWith("/")) {
            siteUrl = siteUrl.substring(0, siteUrl.length() - 1);
        }
        return URI.create(siteUrl + "/v1/chat/completions");
    }

    private String authorizationHeader() {
        return "Bearer " + properties.getAccessToken().trim();
    }

    private String buildUserMessage(String message, String style) {
        String instruction = switch (style) {
            case "concise" -> "请用简洁的中文回答，先给结论，控制在 2 至 3 句话。";
            case "detailed" -> "请用详细的中文回答，给出结论、理由和必要的资料边界，控制在 300 至 500 字。";
            default -> "请用平衡的中文回答，先给结论，再给必要理由，控制在 120 至 220 字。";
        };
        return "【回答方式要求：仅控制表达方式，不改变知识库中的事实边界】\n"
                + instruction
                + "\n\n【用户问题】\n"
                + message;
    }

    private String normalizeStyle(String style) {
        if ("concise".equals(style) || "detailed".equals(style)) {
            return style;
        }
        return "balanced";
    }

    private void checkRateLimit(String requester) {
        boolean guest = requester.startsWith("guest:");
        long minute = clock.millis() / 60_000L;
        int requesterLimit = Math.max(
                1,
                guest
                        ? properties.getGuestRateLimitPerMinute()
                        : properties.getUserRateLimitPerMinute()
        );
        int globalLimit = Math.max(1, properties.getGlobalRateLimitPerMinute());

        synchronized (rateLimitLock) {
            RateWindow current = requesterRateWindows.get(requester);
            int nextRequesterCount = current == null || current.minute() != minute
                    ? 1
                    : current.count() + 1;
            if (nextRequesterCount > requesterLimit) {
                throw new BusinessException(
                        42902,
                        HttpStatus.TOO_MANY_REQUESTS.value(),
                        guest
                                ? "游客提问得有点快，请稍后再试，登录后可继续提问"
                                : "提问得有点快，请稍后再试"
                );
            }

            if (globalRateMinute != minute) {
                globalRateMinute = minute;
                globalRateCount = 0;
            }
            if (globalRateCount + 1 > globalLimit) {
                throw new BusinessException(
                        42903,
                        HttpStatus.TOO_MANY_REQUESTS.value(),
                        "阿 chou 当前提问人数较多，请稍后再试"
                );
            }

            requesterRateWindows.put(requester, new RateWindow(minute, nextRequesterCount));
            globalRateCount += 1;
            if (requesterRateWindows.size() > 5000) {
                requesterRateWindows.entrySet().removeIf(
                        entry -> entry.getValue().minute() < minute - 1
                );
            }
        }
    }

    private String buildSiteSessionId(String requester, String browserSessionId) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(
                    (requester + ":" + browserSessionId).getBytes(StandardCharsets.UTF_8)
            );
            return "jay-" + HexFormat.of().formatHex(hash, 0, 16);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("当前 Java 环境不支持 SHA-256", e);
        }
    }

    private String abbreviate(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        return value.length() <= maxLength ? value : value.substring(0, maxLength) + "…";
    }

    private record RateWindow(long minute, int count) {
    }
}
