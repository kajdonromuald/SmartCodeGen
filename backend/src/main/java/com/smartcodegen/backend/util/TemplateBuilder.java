package com.smartcodegen.backend.util;

<<<<<<< HEAD
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.util.StreamUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
=======
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.util.StreamUtils;
>>>>>>> bfcc9bd2603651546fd374123b746473dd163d1b

@Component
public class TemplateBuilder {

    @Autowired
<<<<<<< HEAD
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
=======
    private ResourceLoader resourceLoader;

    public String getTemplate(String language, String templateName) {
        String templateContent = ""; // Alapértelmezett üres string, ha valami elromlik
        try {
            String resourcePath = "classpath:templates/" + language.toLowerCase() + "/" + templateName;
            System.out.println("DEBUG: TemplateBuilder: Próbálom betölteni a sablont: " + resourcePath); 

            Resource resource = resourceLoader.getResource(resourcePath);

            if (!resource.exists()) {
                System.err.println("HIBA: TemplateBuilder: A sablonfájl NEM TALÁLHATÓ: " + resource.getDescription());
                return "SABLON HIBA: Fájl nem található: " + resource.getDescription();
            }
            if (!resource.isReadable()) {
                System.err.println("HIBA: TemplateBuilder: A sablonfájl NEM OLVASHATÓ: " + resource.getDescription());
                return "SABLON HIBA: Fájl nem olvasható: " + resource.getDescription();
            }

            // --- EZ A RÉSZ KRITIKUS DEBUGGOLÁSHOZ ---
            try {
                // Csak akkor próbáljuk meg lekérni a fájlt, ha az erőforrás támogatja (pl. nem JAR-on belül van)
                if (resource.isFile()) { 
                    System.out.println("DEBUG: TemplateBuilder: Fájl abszolút útvonala: " + resource.getFile().getAbsolutePath());
                } else {
                    System.out.println("DEBUG: TemplateBuilder: Erőforrás nem fizikai fájl (pl. JAR-on belül van).");
                }
            } catch (Exception fileEx) {
                System.err.println("FIGYELEM: Nem sikerült lekérni a fájl abszolút útvonalát (ez normális lehet JAR-ban): " + fileEx.getMessage());
            }
            // ------------------------------------------

            templateContent = StreamUtils.copyToString(resource.getInputStream(), StandardCharsets.UTF_8);
            System.out.println("DEBUG: TemplateBuilder: Sablon sikeresen beolvasva! Hossza: " + templateContent.length() + " karakter."); 

            // --- EZ IS KRITIKUS! ---
            System.out.println("DEBUG: TemplateBuilder: Beolvasott tartalom:\n---START TEMPLATE---\n" + templateContent + "\n---END TEMPLATE---");
            // -----------------------

            return templateContent;

        } catch (IOException e) {
            System.err.println("HIBA: TemplateBuilder: IOException a sablon beolvasásánál: " + e.getMessage());
            e.printStackTrace();
            return "SABLON HIBA: Olvasási probléma: " + e.getMessage();
        } catch (Exception e) {
            System.err.println("HIBA: TemplateBuilder: Általános hiba a sablon beolvasásánál: " + e.getMessage());
            e.printStackTrace();
            return "SABLON HIBA: Általános probléma: " + e.getMessage();
>>>>>>> bfcc9bd2603651546fd374123b746473dd163d1b
        }
    }
}