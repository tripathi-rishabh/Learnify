package com.learnify.controller;

import com.learnify.dto.NotesRequest;
import com.learnify.service.DatabaseService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class NotesController {

    @Autowired
    private DatabaseService dbService;

    @GetMapping("/notes")
    public ResponseEntity<Map<String, Object>> getNotes(HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) {
            Map<String, Object> response = new HashMap<>();
            response.put("error", "Unauthorized.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        String notes = dbService.getNotes(userId);
        Map<String, Object> response = new HashMap<>();
        response.put("notes", notes);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/notes")
    public ResponseEntity<Map<String, Object>> saveNotes(@RequestBody NotesRequest req, HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId == null) {
            Map<String, Object> response = new HashMap<>();
            response.put("error", "Unauthorized.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        dbService.saveNotes(userId, req.getNotes());
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Notes saved successfully!");
        return ResponseEntity.ok(response);
    }
}
