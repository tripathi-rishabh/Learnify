// Function to check if the user is logged in and open workspace
async function openLearnifyPage() {
    const videoLink = document.getElementById('videoLink').value;
    
    if (!videoLink.trim()) {
        alert('Please enter a YouTube link!');
        return;
    }
    
    // Extract video ID from YouTube URL
    let videoId = '';
    
    // Handle different YouTube URL formats
    if (videoLink.includes('youtube.com/watch?v=')) {
        videoId = videoLink.split('v=')[1];
        const ampersandPosition = videoId.indexOf('&');
        if (ampersandPosition !== -1) {
            videoId = videoId.substring(0, ampersandPosition);
        }
    } else if (videoLink.includes('youtu.be/')) {
        videoId = videoLink.split('youtu.be/')[1];
        const ampersandPosition = videoId.indexOf('?');
        if (ampersandPosition !== -1) {
            videoId = videoId.substring(0, ampersandPosition);
        }
    } else if (videoLink.includes('youtube.com/embed/')) {
        videoId = videoLink.split('embed/')[1];
    } else {
        alert('Please enter a valid YouTube link!');
        return;
    }
    
    try {
        // Query the server to check if user session is active
        const res = await fetch('/api/user');
        
        if (res.ok) {
            // Already logged in - Open workspace directly
            window.location.href = `/learning.html?v=${videoId}`;
        } else {
            // Unauthenticated - Store pending video URL and redirect to login page
            localStorage.setItem('pendingVideoId', videoId);
            alert('Please login or create an account to access the workspace.');
            window.location.href = '/login';
        }
    } catch (err) {
        // Fallback offline redirection
        window.location.href = `/learning.html?v=${videoId}`;
    }
}

// Add event listener for Enter key on landing input
document.addEventListener('DOMContentLoaded', function() {
    const videoInput = document.getElementById('videoLink');
    if (videoInput) {
        videoInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                openLearnifyPage();
            }
        });
    }
    
    // Dynamic Navbar Check
    checkUserSession();
});

// Check user status to customize landing navbar
async function checkUserSession() {
    const navMenu = document.getElementById('navMenu');
    const loginLink = document.getElementById('loginLink');
    const signupLink = document.getElementById('signupLink');
    
    if (!navMenu) return;
    
    try {
        const res = await fetch('/api/user');
        if (res.ok) {
            const data = await res.json();
            
            // Remove login and signup links
            if (loginLink) loginLink.style.display = 'none';
            if (signupLink) signupLink.style.display = 'none';
            
            // Append workspace and logout nodes
            const workspaceLi = document.createElement('li');
            workspaceLi.innerHTML = `<a href="/learning.html" style="color: var(--gold-bright); font-weight: bold;"><i class="fa-solid fa-laptop-code"></i> Workspace</a>`;
            navMenu.appendChild(workspaceLi);
            
            const logoutLi = document.createElement('li');
            logoutLi.innerHTML = `<a href="#" onclick="handleLogout(event)"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>`;
            navMenu.appendChild(logoutLi);
        }
    } catch (err) {
        console.log("Offline or server not running.", err);
    }
}

// Logout request handler
async function handleLogout(event) {
    event.preventDefault();
    try {
        const res = await fetch('/api/logout', { method: 'POST' });
        if (res.ok) {
            window.location.reload();
        } else {
            alert('Failed to log out.');
        }
    } catch (err) {
        console.error("Logout request error:", err);
    }
}
