package com.jaychou.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.ai.coze")
public class CozeProperties {

    private String siteUrl = "";
    private String accessToken = "";
    private String projectId = "";
    private long timeoutSeconds = 100;
    private int guestRateLimitPerMinute = 10;
    private int userRateLimitPerMinute = 20;
    private int globalRateLimitPerMinute = 60;

    public String getSiteUrl() {
        return siteUrl;
    }

    public void setSiteUrl(String siteUrl) {
        this.siteUrl = siteUrl;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getProjectId() {
        return projectId;
    }

    public void setProjectId(String projectId) {
        this.projectId = projectId;
    }

    public long getTimeoutSeconds() {
        return timeoutSeconds;
    }

    public void setTimeoutSeconds(long timeoutSeconds) {
        this.timeoutSeconds = timeoutSeconds;
    }

    public int getGuestRateLimitPerMinute() {
        return guestRateLimitPerMinute;
    }

    public void setGuestRateLimitPerMinute(int guestRateLimitPerMinute) {
        this.guestRateLimitPerMinute = guestRateLimitPerMinute;
    }

    public int getUserRateLimitPerMinute() {
        return userRateLimitPerMinute;
    }

    public void setUserRateLimitPerMinute(int userRateLimitPerMinute) {
        this.userRateLimitPerMinute = userRateLimitPerMinute;
    }

    public int getGlobalRateLimitPerMinute() {
        return globalRateLimitPerMinute;
    }

    public void setGlobalRateLimitPerMinute(int globalRateLimitPerMinute) {
        this.globalRateLimitPerMinute = globalRateLimitPerMinute;
    }
}
