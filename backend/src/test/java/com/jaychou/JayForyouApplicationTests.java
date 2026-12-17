package com.jaychou;

import com.jaychou.dto.AiChatRequest;
import com.jaychou.service.CozeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class JayForyouApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CozeService cozeService;

    @Test
    void contextLoads() {

    }

    @Test
    void healthCheckAllowsServerMonitoring() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }

    @Test
    void aChouChatAllowsGuest() throws Exception {
        mockMvc.perform(post("/api/ai/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "message": "推荐一首歌",
                                  "style": "balanced"
                                }
                                """))
                .andExpect(status().isOk());

        verify(cozeService).chat(
                any(AiChatRequest.class),
                argThat(requester -> requester.startsWith("guest:"))
        );
    }

}
