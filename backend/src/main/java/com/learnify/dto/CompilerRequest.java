package com.learnify.dto;

public class CompilerRequest {
    private String language;
    private String code;

    public CompilerRequest() {}

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
}
