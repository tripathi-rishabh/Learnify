// ============================================
// SECURITY CHECK & PROFILE LOADER
// ============================================
let currentUser = null;

window.addEventListener('DOMContentLoaded', async function() {
    // Validate session
    try {
        const res = await fetch('/api/user');
        if (res.ok) {
            currentUser = await res.json();
            
            // Set user profile full name in header, fallback to username
            const profileName = document.getElementById('userProfileName');
            if (profileName) {
                profileName.textContent = currentUser.fullname || currentUser.username;
            }
            
            // Load user-saved notes from server
            loadSavedNotes();
        } else {
            // Unauthorized - redirect to login
            window.location.href = '/login.html';
            return;
        }
    } catch (err) {
        console.error("Auth check failed:", err);
        window.location.href = '/login.html';
        return;
    }

    // Video loader logic
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('v') || 'dQw4w9WgXcQ'; // Default welcome video if none supplied
    
    if (videoId) {
        // Load YouTube iframe
        const iframe = document.getElementById('youtubeFrame');
        if (iframe) iframe.src = `https://www.youtube.com/embed/${videoId}?rel=0`;
        
        // Setup Watch on YouTube link
        const watchLink = document.getElementById('watchOnYoutube');
        if (watchLink) watchLink.href = `https://www.youtube.com/watch?v=${videoId}`;
        
        // Fetch dynamic video title using free noembed API
        fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`)
            .then(res => res.json())
            .then(data => {
                if (data.title) {
                    document.getElementById('videoTitle').textContent = data.title;
                }
            })
            .catch(err => {
                console.log("Could not fetch video title:", err);
            });
    }

    // Initialize compiler tabs
    selectLanguageTab('python');
});

// ============================================
// LOGOUT TRIGGER
// ============================================
async function logoutUser() {
    try {
        const res = await fetch('/api/logout', { method: 'POST' });
        if (res.ok) {
            window.location.href = '/';
        } else {
            alert('Failed to log out.');
        }
    } catch (err) {
        console.error("Logout request error:", err);
    }
}

// ============================================
// WORKSPACE VISIBILITY TOGGLES
// ============================================
const featureMapping = {
    'video': { cardId: 'videoSection', btnId: 'toggle-video' },
    'compiler': { cardId: 'compilerSection', btnId: 'toggle-compiler' },
    'notes': { cardId: 'notesSection', btnId: 'toggle-notes' },
    'calculator': { cardId: 'calculatorSection', btnId: 'toggle-calculator' },
    'ai': { cardId: 'aiSection', btnId: 'toggle-ai' }
};

function toggleFeature(featureName) {
    const config = featureMapping[featureName];
    if (!config) return;
    
    const card = document.getElementById(config.cardId);
    const btn = document.getElementById(config.btnId);
    
    if (card && btn) {
        card.classList.toggle('hidden-card');
        btn.classList.toggle('active');
    }
}

// ============================================
// NOTES: LOAD, AUTO-SAVE & PLAIN TEXT EXPORT
// ============================================
async function loadSavedNotes() {
    const notesArea = document.getElementById('notesArea');
    try {
        const res = await fetch('/api/notes');
        if (res.ok) {
            const data = await res.json();
            if (data.notes) {
                notesArea.innerHTML = data.notes;
            }
        }
    } catch (err) {
        console.error("Failed to load user notes:", err);
    }
}

// Debounced Notes Autosave
let autoSaveTimeout = null;

function autoSaveNotes() {
    clearTimeout(autoSaveTimeout);
    
    autoSaveTimeout = setTimeout(async () => {
        const notesContent = document.getElementById('notesArea').innerHTML;
        try {
            await fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ notes: notesContent })
            });
        } catch (err) {
            console.error("Notes auto-save error:", err);
        }
    }, 1000);
}

// Download notes in clean .txt format
function downloadNotes() {
    const notesArea = document.getElementById('notesArea');
    const plainText = notesArea.innerText || notesArea.textContent;
    
    const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'learnify-notes.txt';
    a.click();
    URL.revokeObjectURL(url);
}

// Format block items
function formatText(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('notesArea').focus();
    autoSaveNotes();
}

function insertLink() {
    const url = prompt("Enter the URL:");
    if (url) {
        formatText('createLink', url);
    }
}

function insertImagePrompt() {
    const url = prompt("Enter image URL:");
    if (url) {
        formatText('insertImage', url);
    }
}

// ============================================
// FULLSCREEN TOGGLE
// ============================================
function toggleFullscreen() {
    const videoCard = document.getElementById('videoSection');
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    
    videoCard.classList.toggle('fullscreen-mode');
    
    if (videoCard.classList.contains('fullscreen-mode')) {
        fullscreenBtn.innerHTML = '<i class="fa-solid fa-compress"></i> Exit';
    } else {
        fullscreenBtn.innerHTML = '<i class="fa-solid fa-expand"></i> Fullscreen';
    }
}

// ============================================
// INLINE CALCULATOR
// ============================================
function appendCalc(value) {
    const display = document.getElementById('calcDisplay');
    if (display.value === 'Error' || display.value === '0') {
        display.value = value;
    } else {
        display.value += value;
    }
}

function clearCalc() {
    document.getElementById('calcDisplay').value = '';
}

function calculateResult() {
    try {
        const result = eval(document.getElementById('calcDisplay').value);
        document.getElementById('calcDisplay').value = result;
    } catch (error) {
        document.getElementById('calcDisplay').value = 'Error';
    }
}

// ============================================
// CODE COMPILER: TABS, LINE NUMBERS & SYNTAX
// ============================================
const codeTemplates = {
    'python': `print("Hello, Learnify!")\n\n# Try writing a loops or definitions here\nfor i in range(5):\n    print(f"Active learning session: {i+1}")\n`,
    'java': `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, Learnify Workspace!");\n        \n        // Write compiler code here\n        int sum = 0;\n        for (int i = 1; i <= 10; i++) {\n            sum += i;\n        }\n        System.out.println("Sum of 1 to 10 is: " + sum);\n    }\n}\n`,
    'c': `#include <stdio.h>\n\nint main() {\n    printf("Hello, Learnify compiler!\\n");\n    \n    // Write structural C code\n    for (int i = 0; i < 5; i++) {\n        printf("Step %d\\n", i + 1);\n    }\n    return 0;\n}\n`,
    'cpp': `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, Learnify C++ Workspace!" << endl;\n    \n    // C++ programming\n    int val = 100;\n    cout << "Value: " << val << endl;\n    return 0;\n}\n`
};

let activeLang = 'python';

function selectLanguageTab(lang) {
    activeLang = lang;
    
    // Update tabs active state
    const tabs = document.querySelectorAll('.editor-tab');
    tabs.forEach(tab => {
        tab.classList.remove('active');
    });
    
    const activeTab = document.getElementById(`tab-${lang}`);
    if (activeTab) activeTab.classList.add('active');
    
    // Sync Select Dropdown
    const select = document.getElementById('languageSelect');
    if (select) select.value = lang;
    
    // Load boilerplate template if currently blank or contains another template
    const editor = document.getElementById('codeEditor');
    if (editor) {
        const currentCode = editor.value.trim();
        let isTemplate = false;
        for (let k in codeTemplates) {
            if (currentCode === codeTemplates[k].trim()) {
                isTemplate = true;
                break;
            }
        }
        
        if (currentCode === "" || isTemplate) {
            editor.value = codeTemplates[lang];
        }
    }
    
    updateLineNumbers();
}

function changeLanguageFromSelect() {
    const select = document.getElementById('languageSelect');
    if (select) selectLanguageTab(select.value);
}

// Generate code editor line numbers dynamically
function updateLineNumbers() {
    const editor = document.getElementById('codeEditor');
    const lineNumbers = document.getElementById('lineNumbers');
    
    if (editor && lineNumbers) {
        const lines = editor.value.split('\n');
        const lineCount = Math.max(lines.length, 1);
        
        let html = '';
        for (let i = 1; i <= lineCount; i++) {
            html += `<span>${i}</span>`;
        }
        lineNumbers.innerHTML = html;
    }
}

// Synchronize line numbers scroll with code text area scroll
function syncEditorScroll() {
    const editor = document.getElementById('codeEditor');
    const lineNumbers = document.getElementById('lineNumbers');
    if (editor && lineNumbers) {
        lineNumbers.scrollTop = editor.scrollTop;
    }
}

// ============================================
// CODE COMPILER EXECUTION (LOCAL SANDBOX RUNNER)
// ============================================
async function runCode() {
    const code = document.getElementById('codeEditor').value;
    const language = document.getElementById('languageSelect').value;
    const output = document.getElementById('codeOutput');
    
    if (!code.trim()) {
        output.textContent = 'Error: Code editor is empty!';
        return;
    }
    
    output.textContent = 'Running compiler locally... Please wait.';
    
    try {
        const response = await fetch('/api/compiler/run', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ language, code })
        });
        
        const result = await response.json();
        
        if (result.run) {
            if (result.run.stdout && result.run.stderr) {
                output.textContent = `${result.run.stdout}\n\n=== Compiler Logs/Errors ===\n${result.run.stderr}`;
            } else if (result.run.stdout) {
                output.textContent = result.run.stdout;
            } else if (result.run.stderr) {
                output.textContent = result.run.stderr;
            } else {
                output.textContent = 'Execution finished. No console logs generated.';
            }
        } else if (result.error) {
            output.textContent = 'Compiler Error:\n' + result.error;
        } else {
            output.textContent = 'Execution failed. Try again.';
        }
    } catch (error) {
        output.textContent = 'Connection Error:\nFailed to compile code locally.\nDetails: ' + error.message;
    }
}

function getFileExtension(language) {
    const extensions = {
        'python': 'py',
        'java': 'java',
        'c': 'c',
        'cpp': 'cpp'
    };
    return extensions[language] || 'txt';
}

function downloadCode() {
    const code = document.getElementById('codeEditor').value;
    const language = document.getElementById('languageSelect').value;
    const extension = getFileExtension(language);
    
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnify-code.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
}

// ============================================
// AI CHATBOT CARD ACTIONS
// ============================================
let currentAI = '';
const aiNames = {
    'huggingface': '🤗 HuggingChat AI',
    'duckai': '🦆 DuckDuckGo AI',
    'chatgpt': '🤖 ChatGPT',
    'gemini': '✨ Google Gemini',
    'copilot': '💡 Microsoft Copilot',
    'perplexity': '🔍 Perplexity AI'
};

function toggleAIWidgetCollapse() {
    toggleFeature('ai');
}

function closeAIWidget() {
    toggleFeature('ai');
}

function openAIWidget() {
    const card = document.getElementById('aiSection');
    const btn = document.getElementById('toggle-ai');
    if (card && btn) {
        card.classList.remove('hidden-card');
        btn.classList.add('active');
    }
}

function loadAIChat(aiType) {
    const loadSection = document.getElementById('aiLoadSection');
    const frameSection = document.getElementById('aiChatFrame');
    const iframe = document.getElementById('aiIframe');
    const nameDisplay = document.getElementById('currentAIName');
    
    const serviceButtons = document.querySelectorAll('.ai-service-btn');
    serviceButtons.forEach(btn => {
        btn.classList.remove('active-service');
        if (btn.textContent.toLowerCase().includes(aiType)) {
            btn.classList.add('active-service');
        }
    });

    if (aiType === 'chatgpt' || aiType === 'gemini' || aiType === 'copilot' || aiType === 'perplexity') {
        let url = '';
        switch(aiType) {
            case 'chatgpt': url = 'https://chatgpt.com/'; break;
            case 'gemini': url = 'https://gemini.google.com/'; break;
            case 'copilot': url = 'https://copilot.microsoft.com/'; break;
            case 'perplexity': url = 'https://www.perplexity.ai/'; break;
        }
        window.open(url, '_blank', 'width=1200,height=800');
        return;
    }
    
    if (loadSection) loadSection.style.display = 'none';
    if (frameSection) frameSection.style.display = 'flex';
    currentAI = aiType;
    if (nameDisplay) nameDisplay.textContent = aiNames[aiType] || 'AI Assistant';
    
    const extLink = document.getElementById('aiExternalLink');
    if (extLink) {
        if (aiType === 'duckai') {
            extLink.style.display = 'inline-flex';
        } else {
            extLink.style.display = 'none';
        }
    }
    
    if (iframe) {
        if (aiType === 'duckai') {
            iframe.src = 'https://duckduckgo.com/chat';
        } else {
            iframe.src = 'https://huggingface.co/chat';
        }
    }
}

function refreshAIChat() {
    const iframe = document.getElementById('aiIframe');
    if (iframe) {
        if (currentAI === 'duckai') {
            iframe.src = 'https://duckduckgo.com/chat?' + new Date().getTime();
        } else if (currentAI === 'huggingface') {
            iframe.src = 'https://huggingface.co/chat?' + new Date().getTime();
        }
    }
}

function closeAIChat() {
    const loadSection = document.getElementById('aiLoadSection');
    const frameSection = document.getElementById('aiChatFrame');
    const iframe = document.getElementById('aiIframe');
    
    if (loadSection) loadSection.style.display = 'flex';
    if (frameSection) frameSection.style.display = 'none';
    if (iframe) iframe.src = '';
    
    const extLink = document.getElementById('aiExternalLink');
    if (extLink) extLink.style.display = 'none';
    
    currentAI = '';
}

// ============================================
// CHAT SEARCH & QUICK PROMPT INTEGRATION
// ============================================
function submitWidgetQuery() {
    const input = document.getElementById('aiHelperSearch');
    const query = input.value.trim();
    if (!query) return;
    
    processPromptQuery(query);
    input.value = '';
}

function applyQuickPrompt(promptText) {
    processPromptQuery(promptText);
}

function processPromptQuery(text) {
    navigator.clipboard.writeText(text).then(() => {
        showPopup(
            "Prompt Copied to Clipboard",
            `"${text}" has been copied! If utilizing HuggingChat, you can paste it directly (Ctrl+V) in the chatbot input.`
        );
    }).catch(err => {
        showPopup("Query Helper", `Prompt content: "${text}". Open chat window to paste your query.`);
    });
    
    if (!currentAI) {
        loadAIChat('huggingface');
    }
}

// Share Video Link helper
function shareVideo() {
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('v') || 'dQw4w9WgXcQ';
    const link = `https://www.youtube.com/watch?v=${videoId}`;
    navigator.clipboard.writeText(link).then(() => {
        showPopup("Link Copied", "YouTube video tutorial link copied to clipboard successfully!");
    });
}

// MAIN DASHBOARD POPUPS (General alerts)
function showPopup(title, content) {
    const pTitle = document.getElementById('popupTitle');
    const pContent = document.getElementById('popupContent');
    const popup = document.getElementById('generalPopup');
    
    if (pTitle && pContent && popup) {
        pTitle.textContent = title;
        pContent.textContent = content;
        popup.style.display = 'flex';
    }
}

function closePopup() {
    const popup = document.getElementById('generalPopup');
    if (popup) popup.style.display = 'none';
}
