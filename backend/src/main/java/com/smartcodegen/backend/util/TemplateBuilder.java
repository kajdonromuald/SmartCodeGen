package com.smartcodegen.backend.util;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.util.StreamUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
public class TemplateBuilder {

    @Autowired
    private ApplicationContext applicationContext;

    public String getTemplate(String language, String templateFileName) {
        String templatePath = "classpath:templates/" + language + "/" + templateFileName;
        System.out.println("DEBUG (TemplateBuilder): Próbálom betölteni a sablont: " + templatePath);

        try {
            Resource resource = applicationContext.getResource(templatePath);
            if (resource.exists()) {
                String templateContent = StreamUtils.copyToString(resource.getInputStream(), StandardCharsets.UTF_8);
                System.out.println("DEBUG (TemplateBuilder): Sablonfájl TALÁLHATÓ: " + templatePath);
                System.out.println("DEBUG (TemplateBuilder): Beolvasott tartalom hossza: " + templateContent.length());
                System.out.println("DEBUG (TemplateBuilder): Beolvasott tartalom eleje: " + templateContent.substring(0, Math.min(templateContent.length(), 100)) + "...");
                return templateContent;
            } else {
                System.err.println("HIBA (TemplateBuilder): A sablonfájl NEM TALÁLHATÓ: " + templatePath);
                return "Hiba: A sablonfájl nem található.";
            }
        } catch (IOException e) {
            System.err.println("HIBA (TemplateBuilder): Hiba a sablon beolvasása közben: " + e.getMessage());
            e.printStackTrace();
            return "Hiba a sablon beolvasása közben.";
        }
    }
}