// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

let currentUsername = null;

// Check authentication on page load
window.addEventListener('DOMContentLoaded', () => {
    const token = sessionStorage.getItem('authToken');
    const username = sessionStorage.getItem('username');
    
    if (!token) {
        // No token, redirect to login
        window.location.href = '../login/login.html';
        return;
    }
    
    currentUsername = username;
    
    // Display username in header
    if (username) {
        document.getElementById('usernameDisplay').textContent = username;
    }
    
    // Verify token is still valid
    verifyToken(token);
    
    // Load profile data
    loadProfile();
});

// Verify token
async function verifyToken(token) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/verify`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            // Token invalid, redirect to login
            sessionStorage.removeItem('authToken');
            sessionStorage.removeItem('username');
            window.location.href = '../login/login.html';
        }
    } catch (error) {
        sessionStorage.removeItem('authToken');
        sessionStorage.removeItem('username');
        window.location.href = '../login/login.html';
    }
}

// Get auth token
function getAuthToken() {
    return sessionStorage.getItem('authToken');
}

// Utility function to make authenticated HTTP requests
async function makeRequest(endpoint, method = 'GET', data = null) {
    const token = getAuthToken();
    if (!token) {
        window.location.href = '../login/login.html';
        return { status: 401, data: { error: "Not authenticated" } };
    }

    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        const result = await response.json();
        
        // If unauthorized, redirect to login
        if (response.status === 401) {
            sessionStorage.removeItem('authToken');
            sessionStorage.removeItem('username');
            window.location.href = '../login/login.html';
            return { status: 401, data: result };
        }
        
        return { status: response.status, data: result };
    } catch (error) {
        return { status: 0, data: { error: error.message } };
    }
}

// Load profile data
async function loadProfile() {
    try {
        const response = await makeRequest('/user/profile');
        
        if (response.status === 200 && response.data) {
            const profile = response.data;
            
            // Display username
            document.getElementById('profileUsername').textContent = profile.username || 'N/A';
            
            // Display user ID
            document.getElementById('profileUserId').textContent = profile.id || 'N/A';
            
            // Display room information
            const roomElement = document.getElementById('profileRoom');
            if (profile.roomId) {
                // Fetch room details
                const roomResponse = await makeRequest(`/rooms/${profile.roomId}`);
                if (roomResponse.status === 200 && roomResponse.data) {
                    roomElement.textContent = roomResponse.data.companyName || profile.roomId;
                } else {
                    roomElement.textContent = profile.roomId;
                }
            } else {
                roomElement.textContent = 'No room assigned';
                roomElement.style.color = '#94a3b8';
            }
            
            // Display avatar
            updateAvatarDisplay(profile.avatar_url);
        } else {
            // Error loading profile
            document.getElementById('profileUsername').textContent = 'Error loading profile';
            document.getElementById('profileUserId').textContent = 'Error';
            document.getElementById('profileRoom').textContent = 'Error';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        document.getElementById('profileUsername').textContent = 'Error loading profile';
        document.getElementById('profileUserId').textContent = 'Error';
        document.getElementById('profileRoom').textContent = 'Error';
    }
}

// Update avatar display
function updateAvatarDisplay(avatarUrl) {
    const avatarPreview = document.getElementById('avatarPreview');
    const avatarPlaceholder = document.getElementById('avatarPlaceholder');
    
    if (avatarUrl) {
        avatarPreview.src = `http://localhost:5000${avatarUrl}`;
        avatarPreview.style.display = 'block';
        avatarPlaceholder.style.display = 'none';
    } else {
        avatarPreview.style.display = 'none';
        avatarPlaceholder.style.display = 'flex';
    }
}

// Upload avatar
document.getElementById('avatarUpload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
    }
    
    const token = getAuthToken();
    if (!token) {
        window.location.href = '../login/login.html';
        return;
    }
    
    const formData = new FormData();
    formData.append('avatar', file);
    
    try {
        const response = await fetch(`${API_BASE_URL}/user/avatar/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            updateAvatarDisplay(result.avatar_url);
            alert('Avatar uploaded successfully!');
        } else {
            alert(result.error || 'Failed to upload avatar');
        }
    } catch (error) {
        console.error('Error uploading avatar:', error);
        alert('Failed to upload avatar');
    }
    
    // Reset input
    e.target.value = '';
});

// Load and display preset avatars
async function loadPresetAvatars() {
    try {
        const response = await makeRequest('/user/avatar/presets');
        const grid = document.getElementById('presetAvatarsGrid');
        grid.innerHTML = '';
        
        if (response.status === 200 && response.data.presets) {
            response.data.presets.forEach(preset => {
                const presetItem = document.createElement('div');
                presetItem.className = 'preset-avatar-item';
                presetItem.innerHTML = `
                    <img src="http://localhost:5000${preset.url}" alt="${preset.name}" class="preset-avatar-img">
                `;
                presetItem.addEventListener('click', () => selectPresetAvatar(preset.name));
                grid.appendChild(presetItem);
            });
        }
    } catch (error) {
        console.error('Error loading preset avatars:', error);
    }
}

// Select preset avatar
async function selectPresetAvatar(presetName) {
    try {
        const response = await makeRequest('/user/avatar/preset', 'POST', { preset_name: presetName });
        
        if (response.status === 200) {
            updateAvatarDisplay(response.data.avatar_url);
            closePresetModal();
            alert('Avatar updated successfully!');
        } else {
            alert(response.data.error || 'Failed to set avatar');
        }
    } catch (error) {
        console.error('Error setting preset avatar:', error);
        alert('Failed to set avatar');
    }
}

// Modal functions
function openPresetModal() {
    document.getElementById('presetModal').style.display = 'flex';
    loadPresetAvatars();
}

function closePresetModal() {
    document.getElementById('presetModal').style.display = 'none';
}

// Event listeners
document.getElementById('choosePresetBtn').addEventListener('click', openPresetModal);
document.getElementById('closePresetModal').addEventListener('click', closePresetModal);

// Close modal when clicking outside
document.getElementById('presetModal').addEventListener('click', (e) => {
    if (e.target.id === 'presetModal') {
        closePresetModal();
    }
});

// Logout functionality
document.getElementById('logoutBtn').addEventListener('click', async () => {
    const token = getAuthToken();
    if (token) {
        try {
            await makeRequest('/auth/logout', 'POST');
        } catch (error) {
            // Continue with logout even if request fails
        }
    }
    sessionStorage.removeItem('authToken');
    sessionStorage.removeItem('username');
    window.location.href = '../login/login.html';
});
