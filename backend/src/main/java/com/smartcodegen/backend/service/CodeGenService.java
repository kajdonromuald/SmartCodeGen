package com.smartcodegen.backend.service;

import com.smartcodegen.backend.model.UserRequest;
<<<<<<< HEAD
import com.smartcodegen.backend.util.TemplateBuilder;
import org.springframework.beans.factory.annotation.Autowired;
=======
>>>>>>> bfcc9bd2603651546fd374123b746473dd163d1b
import org.springframework.stereotype.Service;

@Service
public class CodeGenService {

<<<<<<< HEAD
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
=======
    public String generateCode(UserRequest request) {
        // Egyszerű válasz a kérés alapján
        return "Kód generálva a következő nyelvhez: " + request.getLanguage() +
               " a következő prompt alapján: " + request.getPrompt();
    }
}
>>>>>>> bfcc9bd2603651546fd374123b746473dd163d1b
