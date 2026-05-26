const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const app = express();
const PORT = process.env.PORT || 8000;
const DB_FILE = path.join(__dirname, 'database.json');
const TEMP_RUNS_DIR = path.join(__dirname, 'temp_runs');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: 'learnify-gold-secret-key-135',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 hours
}));

// Initialize database and directories
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], notes: {} }, null, 2));
}
if (!fs.existsSync(TEMP_RUNS_DIR)) {
    fs.mkdirSync(TEMP_RUNS_DIR, { recursive: true });
}

// Database Helpers
function readDB() {
    try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(raw);
    } catch (err) {
        console.error("Error reading database:", err);
        return { users: [], notes: {} };
    }
}

function writeDB(data) {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        console.error("Error writing database:", err);
    }
}

// ============================================
// AUTHENTICATION ROUTING API
// ============================================

// Signup Route
app.post('/api/signup', async (req, res) => {
    const { username, password, fullname } = req.body;
    
    if (!username || !password || !fullname) {
        return res.status(400).json({ error: 'Username, password, and full name are required.' });
    }
    
    const db = readDB();
    const existing = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    
    if (existing) {
        return res.status(400).json({ error: 'Username is already taken.' });
    }
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: '_' + Math.random().toString(36).substr(2, 9),
            username: username,
            password: hashedPassword,
            fullname: fullname
        };
        
        db.users.push(newUser);
        
        // Initialize default empty notes template for the user
        const defaultNotes = `<h3>1. Introduction to React</h3>\n<ul>\n    <li>Components are building blocks.</li>\n    <li>Use functional components for simplicity.</li>\n</ul>\n<h4>Code Example:</h4>\n<pre><code>const Welcome = (props) => {\n  return &lt;h1&gt;Hello, {props.name}&lt;/h1&gt;;\n};</code></pre>`;
        db.notes[newUser.id] = defaultNotes;
        
        writeDB(db);
        
        // Log in the user
        req.session.userId = newUser.id;
        req.session.username = newUser.username;
        req.session.fullname = newUser.fullname;
        
        res.status(201).json({ message: 'Signup successful!', user: { id: newUser.id, username: newUser.username, fullname: newUser.fullname } });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create user account. Try again.' });
    }
});

// Login Route
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }
    
    const db = readDB();
    const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    
    if (!user) {
        return res.status(400).json({ error: 'Invalid username or password.' });
    }
    
    try {
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid username or password.' });
        }
        
        // Login successful, set session
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.fullname = user.fullname;
        
        res.json({ message: 'Login successful!', user: { id: user.id, username: user.username, fullname: user.fullname } });
    } catch (err) {
        res.status(500).json({ error: 'Failed to authenticate user.' });
    }
});

// Logout Route
app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ error: 'Failed to log out.' });
        }
        res.json({ message: 'Logged out successfully.' });
    });
});

// Check Session / Get user info
app.get('/api/user', (req, res) => {
    if (req.session.userId) {
        res.json({ id: req.session.userId, username: req.session.username, fullname: req.session.fullname });
    } else {
        res.status(401).json({ error: 'Unauthorized user.' });
    }
});

// ============================================
// NOTES SYNCHRONIZATION API
// ============================================

// Load Notes
app.get('/api/notes', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized.' });
    }
    
    const db = readDB();
    const userNotes = db.notes[req.session.userId] || '';
    res.json({ notes: userNotes });
});

// Save Notes
app.post('/api/notes', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized.' });
    }
    
    const { notes } = req.body;
    const db = readDB();
    db.notes[req.session.userId] = notes;
    writeDB(db);
    
    res.json({ message: 'Notes saved successfully!' });
});

// ============================================
// LOCAL COMPILER EXECUTION API
// ============================================
app.post('/api/compiler/run', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Unauthorized.' });
    }
    
    const { language, code } = req.body;
    
    if (!language || !code) {
        return res.status(400).json({ error: 'Language and code are required.' });
    }
    
    // Create unique directory for compiling and running this execution to avoid race conditions
    const runId = '_' + Math.random().toString(36).substr(2, 9);
    const runDir = path.join(TEMP_RUNS_DIR, runId);
    
    fs.mkdirSync(runDir, { recursive: true });
    
    let fileName = '';
    let compileCmd = '';
    let executeCmd = '';
    
    switch(language) {
        case 'python':
            fileName = 'main.py';
            executeCmd = `python "${path.join(runDir, fileName)}"`;
            break;
        case 'c':
            fileName = 'main.c';
            const binPathC = path.join(runDir, 'main.exe');
            compileCmd = `gcc "${path.join(runDir, fileName)}" -o "${binPathC}"`;
            executeCmd = `"${binPathC}"`;
            break;
        case 'cpp':
            fileName = 'main.cpp';
            const binPathCpp = path.join(runDir, 'main.exe');
            compileCmd = `g++ "${path.join(runDir, fileName)}" -o "${binPathCpp}"`;
            executeCmd = `"${binPathCpp}"`;
            break;
        case 'java':
            fileName = 'Main.java';
            compileCmd = `javac "${path.join(runDir, fileName)}"`;
            executeCmd = `java -cp "${runDir}" Main`;
            break;
        default:
            return res.status(400).json({ error: 'Unsupported compiler language.' });
    }
    
    const filePath = path.join(runDir, fileName);
    fs.writeFileSync(filePath, code, 'utf8');
    
    const execOptions = {
        timeout: 5000, // 5 seconds execution timeout limit
        maxBuffer: 1024 * 1024 // 1 MB buffer limit
    };
    
    const cleanup = () => {
        try {
            if (fs.existsSync(runDir)) {
                fs.rmSync(runDir, { recursive: true, force: true });
            }
        } catch (err) {
            console.error("Clean up compilation runs folder error:", err);
        }
    };
    
    const runExecution = () => {
        exec(executeCmd, execOptions, (runErr, runStdout, runStderr) => {
            cleanup();
            if (runErr) {
                if (runErr.killed) {
                    return res.json({ run: { stderr: 'Execution Timeout: Program terminated after exceeding 5 seconds.' } });
                }
                return res.json({ run: { stderr: runStderr || runErr.message, stdout: runStdout } });
            }
            res.json({ run: { stdout: runStdout, stderr: runStderr } });
        });
    };
    
    if (compileCmd) {
        exec(compileCmd, execOptions, (compErr, compStdout, compStderr) => {
            if (compErr) {
                cleanup();
                return res.json({ run: { stderr: compStderr || compErr.message } });
            }
            runExecution();
        });
    } else {
        runExecution();
    }
});

// ============================================
// STATIC FILE SERVING
// ============================================
app.use(express.static(__dirname));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, 'signup.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`  LEARNIFY SERVER RUNNING AT http://localhost:${PORT}`);
    console.log(`==================================================\n`);
});
