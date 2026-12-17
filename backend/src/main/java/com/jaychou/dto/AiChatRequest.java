package com.jaychou.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AiChatRequest {

    @NotBlank(message = "问题不能为空")
    @Size(max = 1200, message = "问题不能超过 1200 个字")
    private String message;

    @Size(max = 128, message = "会话编号不能超过 128 个字符")
    private String sessionId;

    @Size(max = 20, message = "回答方式不正确")
    private String style;

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getSessionId() {
        return sessionId;
    }

    public void setSessionId(String sessionId) {
        this.sessionId = sessionId;
    }

    public String getStyle() {
        return style;
    }

    public void setStyle(String style) {
        this.style = style;
    }
}
