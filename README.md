# 🎓 Learnify — Learn Smarter, All in One Place

![Learnify Banner](https://img.shields.io/badge/Learnify-Premium%20Learning%20Platform-d4af37?style=for-the-badge&logo=graduation-cap&logoColor=white)

[![Java](https://img.shields.io/badge/Java-21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3.0-6DB33F?style=flat-square&logo=spring-boot&logoColor=white)](https://spring.io/projects/spring-boot)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg?style=flat-square)](https://opensource.org/licenses/ISC)

**A unified, interactive workspace to watch tutorials, compile code, take notes, calculate, and consult AI assistants — all without switching tabs.**

[🚀 Getting Started](#-getting-started) · [✨ Features](#-features) · [🛠️ Tech Stack](#️-tech-stack) · [📁 Project Structure](#-project-structure) · [🔌 API Reference](#-api-reference)

---

## 📖 Overview

**Learnify** is a full-stack, browser-based educational platform that consolidates the most critical learning tools into a single, distraction-free workspace. Whether you're following a YouTube tutorial, practicing algorithms, writing revision notes, or getting instant AI explanations — Learnify keeps everything in one view so you never lose focus.

The UI is designed with a premium **dark-gold aesthetic**, smooth micro-animations, and a fully responsive layout — built to feel professional and modern right out of the box.

---

## ✨ Features

### 🎬 YouTube Video Player
- Paste any YouTube video URL on the landing page and launch the full workspace instantly.
- Embedded YouTube iframe with full playback controls and fullscreen toggle.
- Displays the video title fetched dynamically via the YouTube oEmbed API.

### 💻 Online Multi-Language Code Compiler
- Supports **Python**, **Java**, **C**, and **C++**.
- Tabbed file interface (`main.py`, `Main.java`, `main.c`, `main.cpp`) for quick language switching.
- Live line number display synced to the code editor.
- Server-side compilation and execution (runs locally on your machine via background processes).
- 5-second execution timeout and 1 MB output buffer to prevent runaway processes.
- Code and compiled binaries cleaned up automatically after each run.

### 📝 Rich Notes Editor
- WYSIWYG-style rich text editor using `contenteditable`.
- Formatting toolbar: **Bold**, *Italic*, `Code Block`, Bullet List, Hyperlink, and Text Highlight.
- Notes are **auto-saved** to the backend every time you type.
- Per-user notes persistence stored server-side in `database/database.json`.

### 🧮 Inline Calculator
- A fully functional calculator embedded in the workspace grid.
- Can be toggled on/off from the header without leaving the workspace.

### 🤖 AI Chat Helper
- Embedded AI panel in the workspace with multiple AI service options (ChatGPT, Gemini, DuckDuckGo AI, HuggingChat, Copilot, Perplexity).
- AI services that support embedding open directly inside a sandboxed iframe.

### 🔐 Authentication System
- Full **Sign Up / Login / Logout** flow with session management.
- Passwords stored as **bcrypt hashes** (salted, 10 rounds) — never in plain text.
- Users must be authenticated to access the learning workspace, use the compiler, or save notes.

---

## 🛠️ Tech Stack

### Frontend
- **HTML5 & Vanilla CSS3**: Page structure, dynamic styles, and custom branding.
- **Vanilla JavaScript (ES6+)**: Interactive components, API integrations, and layout toggles.
- **Typography & Icons**: Google Fonts (Outfit, Fira Code) & FontAwesome 6.

### Backend
- **Java 21 & Spring Boot 3.3**: High-performance backend services and session management.
- **jbcrypt**: Secure password salting and hashing.
- **Gradle**: Dependency management and build automation.

### Data Storage
- **`database/database.json`**: Flat-file JSON database containing user accounts and synced notes.
- **`backend/temp_runs/`**: Transient folders containing compilation assets, automatically deleted post-execution.

---

## 📁 Project Structure

```text
learnify/
│
├── frontend/                 # Client static files
│   ├── index.html            # Landing page
│   ├── login.html            # Login page
│   ├── signup.html           # Sign-up page
│   └── learning.html         # Workspace dashboard
│   ├── style.css             # Main styling rules
│   ├── learning-style.css    # Workspace-specific styling
│   ├── script.js             # Landing page interactions
│   └── learning-script.js    # Workspace logic (compiler, notes, calculator)
│
├── backend/                  # Spring Boot application
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/learnify/
│   │   │   │   ├── LearnifyApplication.java
│   │   │   │   ├── config/WebConfig.java     # Directs requests to /frontend
│   │   │   │   ├── controller/               # Auth, compiler, and notes endpoints
│   │   │   │   ├── dto/                      # Data Transfer Objects
│   │   │   │   ├── model/                    # Database entities
│   │   │   │   └── service/                  # Business logic (database sync)
│   │   │   └── resources/
│   │   │       └── application.properties     # Configures port (8000)
│   ├── build.gradle          # Build and dependencies script
│   └── gradlew / gradlew.bat # Gradle wrapper binaries
│
└── database/                 # Persistent storage
    └── database.json         # Flat-file database (created automatically)
```

---

## 🔌 API Reference

All API routes are served at `http://localhost:8000`.

### Authentication

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| `POST` | `/api/signup` | Register a new user | `{ username, password, fullname }` |
| `POST` | `/api/login` | Log in an existing user | `{ username, password }` |
| `POST` | `/api/logout` | Destroy the current session | — |
| `GET`  | `/api/user` | Get the currently logged-in user | — |

### Notes

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET`  | `/api/notes` | Load saved notes for the current user | ✅ Yes |
| `POST` | `/api/notes` | Save/update notes for the current user | ✅ Yes |

### Compiler

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/compiler/run` | Compile and run code | ✅ Yes |

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed on your system:

- **Java Development Kit (JDK) 21** — [Adoptium OpenJDK 21](https://adoptium.net/)
- **Python 3.x** (for Python compilation)
- **GCC / G++** (for C/C++ compilation)

### Running the Application

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/learnify.git
   cd learnify
   ```

2. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

3. **Start the development server:**
   * **Windows:**
     ```cmd
     gradlew.bat bootRun
     ```
   * **macOS / Linux:**
     ```bash
     ./gradlew bootRun
     ```

4. **Access the application:**
   Open your browser and navigate to:
   ```text
   http://localhost:8000
   ```

---

## 👨‍💻 Developer

**Rishabh Tripathi** — Creator & Full-Stack Developer
*Learnify was built to solve context-switching issues while learning online, keeping all study tools in a single, focused workspace.*
