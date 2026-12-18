package com.jaychou.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jaychou.common.BusinessException;
import com.jaychou.config.CozeProperties;
import com.jaychou.dto.AiChatRequest;
import com.jaychou.dto.AiChatResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class CozeServiceTest {

    private static final Clock FIXED_CLOCK = Clock.fixed(
            Instant.parse("2026-12-18T12:00:00Z"),
            ZoneOffset.UTC
    );

    private static final String SUCCESS_RESPONSE = """
            {
              "choices": [
                {
                  "index": 0,
                  "message": {
                    "role": "assistant",
                    "content": "可以听《晴天》。"
                  },
                  "finish_reason": "stop"
                }
              ]
            }
            """;

    @Test
    void callsDeployedSiteWithOpenAiCompatibleFormat() throws Exception {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        ObjectMapper objectMapper = new ObjectMapper();
        CozeService service = new CozeService(
                builder.build(),
                createProperties(),
                objectMapper
        );

        String expectedSessionId = expectedSiteSession("student", "browser-session");
        server.expect(requestTo("https://coze-site.test/v1/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer test-token"))
                .andExpect(content().json("""
                        {
                          "model": "project-1",
                          "session_id": "%s",
                          "stream": false,
                          "messages": [
                            {
                              "role": "user",
                              "content": "【回答方式要求：仅控制表达方式，不改变知识库中的事实边界】\\n请用简洁的中文回答，先给结论，控制在 2 至 3 句话。\\n\\n【用户问题】\\n推荐一首歌"
                            }
                          ]
                        }
                        """.formatted(expectedSessionId), false))
                .andRespond(withSuccess("""
                        {
                          "choices": [
                            {
                              "index": 0,
                              "message": {
                                "role": "assistant",
                                "tool_calls": [
                                  {
                                    "type": "function",
                                    "function": {
                                      "name": "knowledge_search"
                                    }
                                  }
                                ]
                              },
                              "finish_reason": "tool_calls"
                            },
                            {
                              "index": 1,
                              "message": {
                                "role": "tool",
                                "content": "知识库检索结果"
                              },
                              "finish_reason": "stop"
                            },
                            {
                              "index": 2,
                              "message": {
                                "role": "assistant",
                                "content": "可以听《晴天》。"
                              },
                              "finish_reason": "stop"
                            }
                          ]
                        }
                        """, MediaType.APPLICATION_JSON));

        AiChatRequest request = new AiChatRequest();
        request.setMessage("推荐一首歌");
        request.setSessionId("browser-session");
        request.setStyle("concise");

        AiChatResponse response = service.chat(request, "student");

        assertEquals("可以听《晴天》。", response.getAnswer());
        assertEquals("browser-session", response.getSessionId());
        assertTrue(response.getSteps().isEmpty());
        server.verify();
    }

    @Test
    void reportsMissingDeploymentConfigurationWithoutCallingSite() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CozeProperties properties = createProperties();
        properties.setSiteUrl("");
        CozeService service = new CozeService(
                builder.build(),
                properties,
                new ObjectMapper()
        );

        AiChatRequest request = new AiChatRequest();
        request.setMessage("推荐一首歌");

        BusinessException error = assertThrows(
                BusinessException.class,
                () -> service.chat(request, "student")
        );

        assertEquals(503, error.getHttpStatus());
        assertEquals("阿 chou 还没有完成部署配置，请联系管理员", error.getMessage());
        server.verify();
    }

    @Test
    void limitsGuestsBeforeCallingSiteTooOften() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CozeProperties properties = createProperties();
        properties.setGuestRateLimitPerMinute(1);
        CozeService service = new CozeService(
                builder.build(),
                properties,
                new ObjectMapper(),
                FIXED_CLOCK
        );

        server.expect(requestTo("https://coze-site.test/v1/chat/completions"))
                .andRespond(withSuccess(SUCCESS_RESPONSE, MediaType.APPLICATION_JSON));

        AiChatRequest request = new AiChatRequest();
        request.setMessage("推荐一首歌");
        service.chat(request, "guest:127.0.0.1");

        BusinessException error = assertThrows(
                BusinessException.class,
                () -> service.chat(request, "guest:127.0.0.1")
        );

        assertEquals(429, error.getHttpStatus());
        assertEquals(42902, error.getCode());
        assertEquals(
                "游客提问得有点快，请稍后再试，登录后可继续提问",
                error.getMessage()
        );
        server.verify();
    }

    @Test
    void limitsAuthenticatedUserBeforeCallingSiteTooOften() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CozeProperties properties = createProperties();
        properties.setUserRateLimitPerMinute(1);
        properties.setGlobalRateLimitPerMinute(10);
        CozeService service = new CozeService(
                builder.build(),
                properties,
                new ObjectMapper(),
                FIXED_CLOCK
        );

        server.expect(requestTo("https://coze-site.test/v1/chat/completions"))
                .andRespond(withSuccess(SUCCESS_RESPONSE, MediaType.APPLICATION_JSON));

        AiChatRequest request = new AiChatRequest();
        request.setMessage("推荐一首歌");
        service.chat(request, "user:student");

        BusinessException error = assertThrows(
                BusinessException.class,
                () -> service.chat(request, "user:student")
        );

        assertEquals(429, error.getHttpStatus());
        assertEquals(42902, error.getCode());
        assertEquals("提问得有点快，请稍后再试", error.getMessage());
        server.verify();
    }

    @Test
    void limitsAllRequestersWithSharedGlobalWindow() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        CozeProperties properties = createProperties();
        properties.setGuestRateLimitPerMinute(10);
        properties.setUserRateLimitPerMinute(10);
        properties.setGlobalRateLimitPerMinute(1);
        CozeService service = new CozeService(
                builder.build(),
                properties,
                new ObjectMapper(),
                FIXED_CLOCK
        );

        server.expect(requestTo("https://coze-site.test/v1/chat/completions"))
                .andRespond(withSuccess(SUCCESS_RESPONSE, MediaType.APPLICATION_JSON));

        AiChatRequest request = new AiChatRequest();
        request.setMessage("推荐一首歌");
        service.chat(request, "guest:127.0.0.1");

        BusinessException error = assertThrows(
                BusinessException.class,
                () -> service.chat(request, "user:student")
        );

        assertEquals(429, error.getHttpStatus());
        assertEquals(42903, error.getCode());
        assertEquals("阿 chou 当前提问人数较多，请稍后再试", error.getMessage());
        server.verify();
    }

    private CozeProperties createProperties() {
        CozeProperties properties = new CozeProperties();
        properties.setSiteUrl("https://coze-site.test/");
        properties.setAccessToken("test-token");
        properties.setProjectId("project-1");
        return properties;
    }

    private String expectedSiteSession(String username, String browserSessionId)
            throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hash = digest.digest(
                (username + ":" + browserSessionId).getBytes(StandardCharsets.UTF_8)
        );
        return "jay-" + HexFormat.of().formatHex(hash, 0, 16);
    }
}
