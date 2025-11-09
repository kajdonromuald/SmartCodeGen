package com.smartcodegen.backend.controller;

import com.smartcodegen.backend.model.UserRequest;
import com.smartcodegen.backend.service.CodeGenService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost")
public class CodeGenController {

    @Autowired
    private CodeGenService codeGenService;

    @PostMapping("/generate")
    public ResponseEntity<String> generateCode(@RequestBody UserRequest request) {
<<<<<<< HEAD
        System.out.println("DEBUG: CodeGenController: /api/generate végpont hívva.");
        System.out.println("DEBUG: CodeGenController: Kérés érkezett - prompt: " + request.getPrompt() + ", language: " + request.getLanguage());

        String generatedCode = codeGenService.generateCode(request);

        System.out.println("DEBUG: CodeGenController: Generált kód: " + generatedCode);
=======
        String generatedCode = codeGenService.generateCode(request);
>>>>>>> bfcc9bd2603651546fd374123b746473dd163d1b
        return ResponseEntity.ok(generatedCode);
    }
}