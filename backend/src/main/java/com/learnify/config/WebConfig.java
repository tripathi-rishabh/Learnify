package com.learnify.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.File;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Resolve frontend folder location dynamically
        String frontendPath = "";
        if (new File("../frontend").exists()) {
            frontendPath = "file:../frontend/";
        } else {
            frontendPath = "file:./frontend/";
        }

        // Map all standard request paths to seek files in frontend directory (and fall back to static classpath resources)
        registry.addResourceHandler("/**")
                .addResourceLocations(frontendPath, "classpath:/static/");
    }
}
