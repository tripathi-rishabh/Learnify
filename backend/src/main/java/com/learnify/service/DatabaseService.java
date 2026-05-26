package com.learnify.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnify.model.DatabaseSchema;
import com.learnify.model.User;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;

@Service
public class DatabaseService {
    private static final String DB_FILE_PATH;
    private final ObjectMapper objectMapper = new ObjectMapper();

    static {
        if (new File("../database").exists()) {
            DB_FILE_PATH = "../database/database.json";
        } else {
            DB_FILE_PATH = "database/database.json";
        }
    }

    @PostConstruct
    public void init() {
        File dbFile = new File(DB_FILE_PATH);
        if (!dbFile.exists()) {
            // Ensure parent directory exists
            File parentDir = dbFile.getParentFile();
            if (parentDir != null && !parentDir.exists()) {
                parentDir.mkdirs();
            }
            try {
                DatabaseSchema schema = new DatabaseSchema();
                objectMapper.writerWithDefaultPrettyPrinter().writeValue(dbFile, schema);
            } catch (IOException e) {
                System.err.println("Error initializing database.json: " + e.getMessage());
            }
        }
        
        // Ensure temp_runs folder exists
        String tempRunsPath = "";
        if (new File("backend").exists()) {
            tempRunsPath = "backend/temp_runs";
        } else {
            tempRunsPath = "temp_runs";
        }
        File tempRunsDir = new File(tempRunsPath);
        if (!tempRunsDir.exists()) {
            tempRunsDir.mkdirs();
        }
    }

    public synchronized DatabaseSchema readDB() {
        File dbFile = new File(DB_FILE_PATH);
        try {
            if (dbFile.exists()) {
                return objectMapper.readValue(dbFile, DatabaseSchema.class);
            }
        } catch (IOException e) {
            System.err.println("Error reading database.json: " + e.getMessage());
        }
        return new DatabaseSchema();
    }

    public synchronized void writeDB(DatabaseSchema schema) {
        File dbFile = new File(DB_FILE_PATH);
        try {
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(dbFile, schema);
        } catch (IOException e) {
            System.err.println("Error writing database.json: " + e.getMessage());
        }
    }

    public synchronized User findByUsername(String username) {
        if (username == null) return null;
        DatabaseSchema db = readDB();
        for (User u : db.getUsers()) {
            if (username.equalsIgnoreCase(u.getUsername())) {
                return u;
            }
        }
        return null;
    }

    public synchronized void saveUser(User user) {
        DatabaseSchema db = readDB();
        db.getUsers().add(user);
        writeDB(db);
    }

    public synchronized String getNotes(String userId) {
        DatabaseSchema db = readDB();
        return db.getNotes().getOrDefault(userId, "");
    }

    public synchronized void saveNotes(String userId, String notes) {
        DatabaseSchema db = readDB();
        db.getNotes().put(userId, notes);
        writeDB(db);
    }
}
