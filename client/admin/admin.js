// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Admin username constant
const ADMIN_USERNAME = 'admin';

let currentUsername = null;

// Check authentication on page load
window.addEventListener('DOMContentLoaded', () => {
    const token = sessionStorage.getItem('authToken');
    const username = sessionStorage.getItem('username');
    
    if (!token) {
        window.location.href = '../login/login.html';
        return;
    }
    
    currentUsername = username;
    
    // Display username
    if (username) {
        document.getElementById('usernameDisplay').textContent = username;
    }
    
    // Verify token is still valid
    verifyToken(token);
    
    // Check if user is admin
    if (username !== ADMIN_USERNAME) {
        // Show access denied message
        document.getElementById('accessDenied').classList.remove('hidden');
        document.getElementById('adminContent').classList.add('hidden');
        return;
    }
    
    // User is admin - show admin content
    document.getElementById('accessDenied').classList.add('hidden');
    document.getElementById('adminContent').classList.remove('hidden');
    
    // Load rooms
    loadRooms();
    
    // Setup refresh button
    document.getElementById('refreshBtn').addEventListener('click', loadRooms);
    
    // Setup add room button
    document.getElementById('addRoomBtn').addEventListener('click', openAddRoomModal);
    
    // Setup modal close buttons
    document.getElementById('closeModalBtn').addEventListener('click', closeAddRoomModal);
    document.getElementById('cancelAddRoom').addEventListener('click', closeAddRoomModal);
    document.querySelector('.modal-overlay').addEventListener('click', closeAddRoomModal);
    
    // Setup add room form
    document.getElementById('addRoomForm').addEventListener('submit', handleAddRoom);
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

// Make authenticated request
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

// Load all rooms
async function loadRooms() {
    const tableBody = document.getElementById('roomsTableBody');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.querySelector('.table-container');
    
    // Show loading state
    tableBody.innerHTML = `
        <tr class="loading-row">
            <td colspan="4">
                <div class="loading-indicator">Loading rooms...</div>
            </td>
        </tr>
    `;
    emptyState.classList.add('hidden');
    tableContainer.style.display = 'block';
    
    try {
        const response = await makeRequest('/rooms');
        
        if (response.status === 200 && response.data.rooms) {
            const rooms = response.data.rooms;
            
            if (rooms.length === 0) {
                tableContainer.style.display = 'none';
                emptyState.classList.remove('hidden');
            } else {
                tableBody.innerHTML = '';
                rooms.forEach(room => {
                    const row = createRoomRow(room);
                    tableBody.appendChild(row);
                });
            }
        } else {
            tableBody.innerHTML = `
                <tr class="loading-row">
                    <td colspan="4">
                        <div class="loading-indicator" style="color: #ef4444;">
                            Error loading rooms. Please try again.
                        </div>
                    </td>
                </tr>
            `;
        }
    } catch (error) {
        console.error('Error loading rooms:', error);
        tableBody.innerHTML = `
            <tr class="loading-row">
                <td colspan="4">
                    <div class="loading-indicator" style="color: #ef4444;">
                        Error loading rooms. Please try again.
                    </div>
                </td>
            </tr>
        `;
    }
}

// Create a table row for a room
function createRoomRow(room) {
    const row = document.createElement('tr');
    row.setAttribute('data-room-id', room.id);
    
    // Get first letter of company name for icon
    const firstLetter = room.companyName.charAt(0).toLowerCase();
    const iconClass = `icon-${firstLetter}`;
    
    row.innerHTML = `
        <td>
            <span class="room-id">${escapeHtml(room.id)}</span>
        </td>
        <td>
            <div class="company-name">
                <div class="company-icon ${iconClass}">
                    ${firstLetter.toUpperCase()}
                </div>
                ${escapeHtml(room.companyName)}
            </div>
        </td>
        <td>
            <div class="invitation-code-cell" data-room-id="${escapeHtml(room.id)}">
                <button class="btn btn-generate" onclick="generateInvitationCode('${escapeHtml(room.id)}')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
                    </svg>
                    Generate Code
                </button>
            </div>
        </td>
        <td>
            <div class="action-buttons">
                <a href="room-manage.html?roomId=${encodeURIComponent(room.id)}" class="btn btn-manage">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 20h9"/>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    Manage
                </a>
            </div>
        </td>
    `;
    
    return row;
}

// Generate invitation code for a room
async function generateInvitationCode(roomId) {
    const cell = document.querySelector(`.invitation-code-cell[data-room-id="${roomId}"]`);
    if (!cell) return;
    
    // Show loading state
    cell.innerHTML = `
        <div class="code-loading">
            <span class="loading-spinner"></span>
            Generating...
        </div>
    `;
    
    try {
        const response = await makeRequest(`/rooms/${roomId}/invitation-code`, 'POST');
        
        if (response.status === 201 && response.data.code) {
            const code = response.data.code;
            cell.innerHTML = `
                <div class="generated-code">
                    <span class="code-value">${escapeHtml(code)}</span>
                    <button class="btn-copy" onclick="copyToClipboard('${escapeHtml(code)}', this)" title="Copy code">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                    </button>
                    <button class="btn btn-generate btn-small" onclick="generateInvitationCode('${escapeHtml(roomId)}')" title="Generate new code">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16"/>
                        </svg>
                    </button>
                </div>
            `;
        } else {
            cell.innerHTML = `
                <div class="code-error">
                    <span>Error generating code</span>
                    <button class="btn btn-generate btn-small" onclick="generateInvitationCode('${escapeHtml(roomId)}')">Retry</button>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error generating invitation code:', error);
        cell.innerHTML = `
            <div class="code-error">
                <span>Error</span>
                <button class="btn btn-generate btn-small" onclick="generateInvitationCode('${escapeHtml(roomId)}')">Retry</button>
            </div>
        `;
    }
}

// Copy to clipboard
async function copyToClipboard(text, button) {
    try {
        await navigator.clipboard.writeText(text);
        
        // Show success feedback
        const originalHTML = button.innerHTML;
        button.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
            </svg>
        `;
        button.classList.add('copied');
        
        setTimeout(() => {
            button.innerHTML = originalHTML;
            button.classList.remove('copied');
        }, 2000);
    } catch (error) {
        console.error('Failed to copy:', error);
        alert('Failed to copy code. Please copy manually: ' + text);
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Open add room modal
function openAddRoomModal() {
    const modal = document.getElementById('addRoomModal');
    modal.classList.remove('hidden');
    document.getElementById('roomId').focus();
}

// Close add room modal
function closeAddRoomModal() {
    const modal = document.getElementById('addRoomModal');
    modal.classList.add('hidden');
    document.getElementById('addRoomForm').reset();
    document.getElementById('addRoomError').classList.add('hidden');
}

// Handle add room form submission
async function handleAddRoom(e) {
    e.preventDefault();
    
    const roomId = document.getElementById('roomId').value.trim();
    const companyName = document.getElementById('companyName').value.trim();
    const errorDiv = document.getElementById('addRoomError');
    
    if (!roomId || !companyName) {
        errorDiv.textContent = 'Please fill in all fields';
        errorDiv.classList.remove('hidden');
        return;
    }
    
    // Hide previous errors
    errorDiv.classList.add('hidden');
    
    try {
        const response = await makeRequest('/rooms', 'POST', {
            roomId: roomId,
            companyName: companyName
        });
        
        if (response.status === 201) {
            closeAddRoomModal();
            loadRooms(); // Refresh the rooms list
        } else {
            errorDiv.textContent = response.data.error || 'Failed to create room';
            errorDiv.classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error creating room:', error);
        errorDiv.textContent = 'An error occurred. Please try again.';
        errorDiv.classList.remove('hidden');
    }
}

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

