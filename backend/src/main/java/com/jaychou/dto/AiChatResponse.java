package com.jaychou.dto;

import java.util.List;

public class AiChatResponse {

    private final String answer;
    private final String sessionId;
    private final List<String> steps;

    public AiChatResponse(String answer, String sessionId, List<String> steps) {
        this.answer = answer;
        this.sessionId = sessionId;
        this.steps = steps;
    }

    public String getAnswer() {
        return answer;
    }

    public String getSessionId() {
        return sessionId;
    }

    public List<String> getSteps() {
        return steps;
    }
}
