document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }
    
    // Fetch user profile
    fetchUserProfile();
    
    // Add event listeners
    document.getElementById('logout-btn').addEventListener('click', logout);
    
    // Add event listeners for header buttons
    const browseBtn = document.querySelector('.header-btn');
    const watchlistBtn = document.querySelector('.header-btn.secondary');
    const watchNowBtn = document.querySelector('.watch-btn');
    
    if (browseBtn) {
        browseBtn.addEventListener('click', () => {
            document.querySelector('#movies').scrollIntoView({ behavior: 'smooth' });
        });
    }
    
    if (watchlistBtn) {
        watchlistBtn.addEventListener('click', () => {
            // Find the My List section and scroll to it
            const sections = document.querySelectorAll('.dashboard-section');
            for (let section of sections) {
                if (section.querySelector('h2')?.textContent === 'My List') {
                    section.scrollIntoView({ behavior: 'smooth' });
                    break;
                }
            }
        });
    }
    
    if (watchNowBtn) {
        watchNowBtn.addEventListener('click', () => {
            alert('Playing Mr. Robot...');
            // In a real app, this would open the video player
        });
    }
    
    // Add hover effects to content cards
    const contentCards = document.querySelectorAll('.content-card');
    contentCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'scale(1.05)';
            card.style.boxShadow = '0 10px 20px rgba(0, 0, 0, 0.3)';
            card.style.zIndex = '10';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'scale(1)';
            card.style.boxShadow = 'none';
            card.style.zIndex = '1';
        });
        
        card.addEventListener('click', () => {
            const title = card.querySelector('h3').textContent;
            alert(`Playing ${title}...`);
            // In a real app, this would open the video player
        });
    });
});

// Fetch user profile from API
async function fetchUserProfile() {
    const token = localStorage.getItem('authToken');
    
    try {
        const response = await fetch('/api/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            updateProfileUI(data.user);
        } else {
            console.error('Failed to fetch profile');
            // If token is invalid, redirect to login
            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('authToken');
                window.location.href = '/login.html';
            }
        }
    } catch (error) {
        console.error('Error fetching profile:', error);
        // For demo purposes, use a default user
        updateProfileUI({
            fullname: 'John Doe',
            email: 'john.doe@example.com',
            created_at: '2024-01-15'
        });
    }
}

// Update UI with user profile data
function updateProfileUI(user) {
    // Update username in navbar
    const usernameElements = document.querySelectorAll('.username, #user-name');
    usernameElements.forEach(element => {
        element.textContent = user.fullname;
    });
    
    // Update profile section
    const profileNameEl = document.getElementById('profile-name');
    const profileEmailEl = document.getElementById('profile-email');
    const memberSinceEl = document.getElementById('member-since');
    
    if (profileNameEl) profileNameEl.textContent = user.fullname;
    if (profileEmailEl) profileEmailEl.textContent = user.email;
    
    // Format date
    if (memberSinceEl && user.created_at) {
        const memberSince = new Date(user.created_at);
        memberSinceEl.textContent = memberSince.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long'
        });
    }
}

// Logout function
function logout(e) {
    e.preventDefault();
    
    // Clear token
    localStorage.removeItem('authToken');
    
    // Redirect to login page
    window.location.href = '/login.html';
}

// Add additional styling to content sliders
document.addEventListener('DOMContentLoaded', () => {
    const contentSliders = document.querySelectorAll('.content-slider');
    
    contentSliders.forEach(slider => {
        slider.style.transition = 'all 0.3s ease';
        
        // Add hover effect for content sliders
        slider.addEventListener('mouseenter', () => {
            slider.style.transform = 'translateY(-5px)';
        });
        
        slider.addEventListener('mouseleave', () => {
            slider.style.transform = 'translateY(0)';
        });
    });
}); 