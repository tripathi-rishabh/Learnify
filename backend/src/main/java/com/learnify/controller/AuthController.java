package com.learnify.controller;

import com.learnify.dto.LoginRequest;
import com.learnify.dto.SignupRequest;
import com.learnify.model.User;
import com.learnify.service.DatabaseService;
import jakarta.servlet.http.HttpSession;
import org.mindrot.jbcrypt.BCrypt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class AuthController {

    @Autowired
    private DatabaseService dbService;

    @PostMapping("/signup")
    public ResponseEntity<Map<String, Object>> signup(@RequestBody SignupRequest req, HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        String username = req.getUsername();
        String password = req.getPassword();
        String fullname = req.getFullname();

        if (username == null || username.trim().isEmpty() ||
            password == null || password.trim().isEmpty() ||
            fullname == null || fullname.trim().isEmpty()) {
            response.put("error", "Username, password, and full name are required.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            User existing = dbService.findByUsername(username);
            if (existing != null) {
                response.put("error", "Username is already taken.");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            String hashedPassword = BCrypt.hashpw(password, BCrypt.gensalt(10));
            String userId = "_" + UUID.randomUUID().toString().replaceAll("-", "").substring(0, 9);

            User newUser = new User(userId, username, hashedPassword, fullname);
            dbService.saveUser(newUser);

            // Set default notes template
            String defaultNotes = "<h3>1. Introduction to React</h3>\n" +
                    "<ul>\n" +
                    "    <li>Components are building blocks.</li>\n" +
                    "    <li>Use functional components for simplicity.</li>\n" +
                    "</ul>\n" +
                    "<h4>Code Example:</h4>\n" +
                    "<pre><code>const Welcome = (props) => {\n" +
                    "  return &lt;h1&gt;Hello, {props.name}&lt;/h1&gt;;\n" +
                    "};</code></pre>";
            dbService.saveNotes(userId, defaultNotes);

            // Log in the user by saving to session
            session.setAttribute("userId", userId);
            session.setAttribute("username", username);
            session.setAttribute("fullname", fullname);

            response.put("message", "Signup successful!");
            response.put("user", Map.of("id", userId, "username", username, "fullname", fullname));
            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (Exception e) {
            response.put("error", "Failed to create user account. Try again.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest req, HttpSession session) {
        Map<String, Object> response = new HashMap<>();
        String username = req.getUsername();
        String password = req.getPassword();

        if (username == null || username.trim().isEmpty() ||
            password == null || password.trim().isEmpty()) {
            response.put("error", "Username and password are required.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            User user = dbService.findByUsername(username);
            if (user == null || !BCrypt.checkpw(password, user.getPassword())) {
                response.put("error", "Invalid username or password.");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
            }

            // Set session
            session.setAttribute("userId", user.getId());
            session.setAttribute("username", user.getUsername());
            session.setAttribute("fullname", user.getFullname());

            response.put("message", "Login successful!");
            response.put("user", Map.of("id", user.getId(), "username", user.getUsername(), "fullname", user.getFullname() != null ? user.getFullname() : ""));
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("error", "Failed to authenticate user.");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpSession session) {
        session.invalidate();
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Logged out successfully.");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/user")
    public ResponseEntity<Map<String, Object>> getUser(HttpSession session) {
        String userId = (String) session.getAttribute("userId");
        if (userId != null) {
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", userId);
            userMap.put("username", session.getAttribute("username"));
            userMap.put("fullname", session.getAttribute("fullname"));
            return ResponseEntity.ok(userMap);
        } else {
            Map<String, Object> response = new HashMap<>();
            response.put("error", "Unauthorized user.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }
}
