package com.smartcodegen.backend.service;

import com.smartcodegen.backend.model.UserRequest;
import com.smartcodegen.backend.util.TemplateBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class CodeGenService {

    @Autowired
    private TemplateBuilder templateBuilder;

    public String generateCode(UserRequest request) {
        System.out.println("DEBUG: CodeGenService: generateCode hívva. Prompt: " + request.getPrompt() + ", Language: " + request.getLanguage());

        String language = request.getLanguage().toString().toLowerCase();
        String templateFileName = "hello_world_template.txt"; // Változtattam a nevet, lásd lentebb

        String templateContent = templateBuilder.getTemplate(language, templateFileName);

        if (templateContent.startsWith("Hiba:")) {
            return templateContent;
        }

        String generatedCode = templateContent.replace("%MESSAGE%", request.getPrompt());

        System.out.println("DEBUG: CodeGenService: Feldolgozott kód: \n" + generatedCode);
        return generatedCode;
    }
}