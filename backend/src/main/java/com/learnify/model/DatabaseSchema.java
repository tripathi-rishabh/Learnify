package com.learnify.model;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class DatabaseSchema {
    private List<User> users = new ArrayList<>();
    private Map<String, String> notes = new HashMap<>();

    public DatabaseSchema() {}

    public List<User> getUsers() { return users; }
    public void setUsers(List<User> users) { this.users = users; }

    public Map<String, String> getNotes() { return notes; }
    public void setNotes(Map<String, String> notes) { this.notes = notes; }
}
