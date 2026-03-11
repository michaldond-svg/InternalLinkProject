// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Admin username constant
const ADMIN_USERNAME = 'admin';

let currentUsername = null;
let currentRoomId = null;
let currentRoom = null;

// Check authentication and load room on page load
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
        document.getElementById('mainContent').classList.add('hidden');
        document.getElementById('roomNotFound').classList.add('hidden');
        return;
    }
    
    // Get room ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentRoomId = urlParams.get('roomId');
    
    if (!currentRoomId) {
        document.getElementById('roomNotFound').classList.remove('hidden');
        document.getElementById('accessDenied').classList.add('hidden');
        document.getElementById('mainContent').classList.add('hidden');
        return;
    }
    
    // User is admin and has roomId - load room data
    document.getElementById('accessDenied').classList.add('hidden');
    document.getElementById('roomNotFound').classList.add('hidden');
    document.getElementById('mainContent').classList.remove('hidden');
    
    // Load all rooms for the switcher
    loadAllRooms();
    
    // Load room details, users, and messages
    loadRoomDetails();
    loadRoomUsers();
    loadRoomMessages();
    
    // Setup event listeners
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    document.getElementById('editRoomBtn').addEventListener('click', showEditForm);
    document.getElementById('cancelEditBtn').addEventListener('click', hideEditForm);
    document.getElementById('saveEditBtn').addEventListener('click', saveRoomChanges);
    document.getElementById('refreshUsersBtn').addEventListener('click', loadRoomUsers);
    document.getElementById('refreshMessagesBtn').addEventListener('click', loadRoomMessages);
    document.getElementById('roomSelect').addEventListener('change', handleRoomSwitch);
}

// Load all rooms for the switcher dropdown
async function loadAllRooms() {
    const roomSelect = document.getElementById('roomSelect');
    
    try {
        const response = await makeRequest('/rooms');
        
        if (response.status === 200 && response.data.rooms) {
            const rooms = response.data.rooms;
            
            roomSelect.innerHTML = '';
            rooms.forEach(room => {
                const option = document.createElement('option');
                option.value = room.id;
                option.textContent = room.companyName;
                if (room.id === currentRoomId) {
                    option.selected = true;
                }
                roomSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading rooms:', error);
        roomSelect.innerHTML = '<option value="">Error loading rooms</option>';
    }
}

// Handle room switch
function handleRoomSwitch() {
    const roomSelect = document.getElementById('roomSelect');
    const selectedRoomId = roomSelect.value;
    
    if (selectedRoomId && selectedRoomId !== currentRoomId) {
        // Navigate to the selected room
        window.location.href = `room-manage.html?roomId=${encodeURIComponent(selectedRoomId)}`;
    }
}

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

// Load room details
async function loadRoomDetails() {
    try {
        const response = await makeRequest(`/rooms/${currentRoomId}`);
        
        if (response.status === 200) {
            currentRoom = response.data;
            updateRoomDisplay(currentRoom);
        } else if (response.status === 404) {
            document.getElementById('roomNotFound').classList.remove('hidden');
            document.getElementById('mainContent').classList.add('hidden');
        } else {
            showToast('Error loading room details', 'error');
        }
    } catch (error) {
        console.error('Error loading room:', error);
        showToast('Error loading room details', 'error');
    }
}

// Update room display
function updateRoomDisplay(room) {
    const firstLetter = room.companyName.charAt(0).toLowerCase();
    const iconClass = `icon-${firstLetter}`;
    
    document.getElementById('roomTitle').textContent = room.companyName;
    document.getElementById('roomIdBadge').textContent = room.id;
    
    const companyIcon = document.getElementById('companyIcon');
    companyIcon.textContent = firstLetter.toUpperCase();
    companyIcon.className = `company-icon ${iconClass}`;
    
    // Update page title
    document.title = `InternalLink - ${room.companyName}`;
}

// Show edit form
function showEditForm() {
    document.getElementById('editForm').classList.remove('hidden');
    document.getElementById('companyNameInput').value = currentRoom.companyName;
    document.getElementById('companyNameInput').focus();
    document.getElementById('editRoomBtn').classList.add('hidden');
}

// Hide edit form
function hideEditForm() {
    document.getElementById('editForm').classList.add('hidden');
    document.getElementById('editRoomBtn').classList.remove('hidden');
}

// Save room changes
async function saveRoomChanges() {
    const newCompanyName = document.getElementById('companyNameInput').value.trim();
    
    if (!newCompanyName) {
        showToast('Company name cannot be empty', 'error');
        return;
    }
    
    if (newCompanyName === currentRoom.companyName) {
        hideEditForm();
        return;
    }
    
    const saveBtn = document.getElementById('saveEditBtn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = `
        <span class="loading-spinner" style="width:14px;height:14px;border-width:2px;"></span>
        Saving...
    `;
    
    try {
        const response = await makeRequest(`/rooms/${currentRoomId}`, 'PUT', {
            companyName: newCompanyName
        });
        
        if (response.status === 200) {
            currentRoom = response.data;
            updateRoomDisplay(currentRoom);
            hideEditForm();
            showToast('Room updated successfully', 'success');
        } else {
            showToast(response.data.error || 'Error updating room', 'error');
        }
    } catch (error) {
        console.error('Error saving room:', error);
        showToast('Error updating room', 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
            </svg>
            Save Changes
        `;
    }
}

// Load room users
async function loadRoomUsers() {
    const tableBody = document.getElementById('usersTableBody');
    const emptyState = document.getElementById('emptyUsersState');
    const tableContainer = document.querySelector('.table-container');
    const userCount = document.getElementById('userCount');
    
    // Show loading state
    tableBody.innerHTML = `
        <tr class="loading-row">
            <td colspan="4">
                <div class="loading-indicator">Loading users...</div>
            </td>
        </tr>
    `;
    emptyState.classList.add('hidden');
    tableContainer.style.display = 'block';
    
    try {
        const response = await makeRequest(`/rooms/${currentRoomId}/users`);
        
        if (response.status === 200 && response.data.users) {
            const users = response.data.users;
            userCount.textContent = `(${users.length})`;
            
            if (users.length === 0) {
                tableContainer.style.display = 'none';
                emptyState.classList.remove('hidden');
            } else {
                tableBody.innerHTML = '';
                users.forEach(user => {
                    const row = createUserRow(user);
                    tableBody.appendChild(row);
                });
                
                // Setup event listeners for dropdowns
                setupDropdownListeners();
            }
        } else {
            tableBody.innerHTML = `
                <tr class="loading-row">
                    <td colspan="4">
                        <div class="loading-indicator" style="color: #ef4444;">
                            Error loading users. Please try again.
                        </div>
                    </td>
                </tr>
            `;
        }
    } catch (error) {
        console.error('Error loading users:', error);
        tableBody.innerHTML = `
            <tr class="loading-row">
                <td colspan="4">
                    <div class="loading-indicator" style="color: #ef4444;">
                        Error loading users. Please try again.
                    </div>
                </td>
            </tr>
        `;
    }
}

// Create a table row for a user
function createUserRow(user) {
    const row = document.createElement('tr');
    
    const firstLetter = user.username.charAt(0).toLowerCase();
    const iconClass = `icon-${firstLetter}`;
    
    // Format date
    const createdAt = user.created_at ? formatDate(user.created_at) : 'N/A';
    
    // Check if user is muted
    const isMuted = user.muted_until && new Date(user.muted_until) > new Date();
    const muteStatus = isMuted ? `<span class="mute-badge">Muted</span>` : '';
    
    // Check if user is active
    const isActive = user.is_active !== false; // Default to true if not specified
    const activeStatus = isActive ? '' : `<span class="inactive-badge">Inactive</span>`;
    
    row.innerHTML = `
        <td>
            <span class="user-id">#${escapeHtml(String(user.id))}</span>
        </td>
        <td>
            <div class="username-cell">
                <div class="user-avatar ${iconClass}">
                    ${firstLetter.toUpperCase()}
                </div>
                <span class="username-text">${escapeHtml(user.username)}</span>
                ${muteStatus}
                ${activeStatus}
            </div>
        </td>
        <td>
            <span class="date-cell">${createdAt}</span>
        </td>
        <td>
            <div class="actions-cell">
                <div class="dropdown">
                    <button class="dropdown-btn" data-username="${escapeHtml(user.username)}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="1"/>
                            <circle cx="12" cy="5" r="1"/>
                            <circle cx="12" cy="19" r="1"/>
                        </svg>
                    </button>
                    <div class="dropdown-menu" data-dropdown="${escapeHtml(user.username)}">
                        ${isActive ? `
                        <button class="dropdown-item" data-action="deactivate" data-username="${escapeHtml(user.username)}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <circle cx="12" cy="12" r="10"/>
                                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
                            </svg>
                            Deactivate Account
                        </button>
                        ` : `
                        <button class="dropdown-item" data-action="activate" data-username="${escapeHtml(user.username)}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"/>
                            </svg>
                            Activate Account
                        </button>
                        `}
                        <div class="dropdown-divider"></div>
                        <button class="dropdown-item" data-action="mute" data-username="${escapeHtml(user.username)}" data-hours="24">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"/>
                            </svg>
                            Mute for 24 hours
                        </button>
                        <button class="dropdown-item" data-action="mute" data-username="${escapeHtml(user.username)}" data-hours="168">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"/>
                            </svg>
                            Mute for week
                        </button>
                        <button class="dropdown-item" data-action="unmute" data-username="${escapeHtml(user.username)}">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M9 12l2 2 4-4"/>
                                <path d="M21 12c-1 0-3-1-3-3s2-3 3-3 3 1 3 3-2 3-3 3"/>
                                <path d="M3 12c1 0 3-1 3-3s-2-3-3-3-3 1-3 3 2 3 3 3"/>
                                <path d="M13 12h3a2 2 0 0 1 2 2v1"/>
                                <path d="M11 12H8a2 2 0 0 0-2 2v1"/>
                            </svg>
                            Unmute
                        </button>
                    </div>
                </div>
            </div>
        </td>
    `;
    
    return row;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Load room messages
async function loadRoomMessages() {
    const chatContainer = document.getElementById('chatContainer');
    const chatMessages = document.getElementById('chatMessages');
    const emptyState = document.getElementById('emptyMessagesState');
    const messageCount = document.getElementById('messageCount');
    
    // Show loading state
    chatMessages.innerHTML = `<div class="loading-indicator">Loading messages...</div>`;
    emptyState.classList.add('hidden');
    chatContainer.style.display = 'block';
    
    try {
        const response = await makeRequest(`/rooms/${currentRoomId}/messages`);
        
        if (response.status === 200 && response.data.messages) {
            const messages = response.data.messages;
            messageCount.textContent = `(${messages.length})`;
            
            if (messages.length === 0) {
                chatContainer.style.display = 'none';
                emptyState.classList.remove('hidden');
            } else {
                chatMessages.innerHTML = '';
                messages.forEach(msg => {
                    const messageEl = createMessageElement(msg);
                    chatMessages.appendChild(messageEl);
                });
                // Scroll to bottom
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        } else {
            chatMessages.innerHTML = `
                <div class="loading-indicator" style="color: #ef4444;">
                    Error loading messages. Please try again.
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading messages:', error);
        chatMessages.innerHTML = `
            <div class="loading-indicator" style="color: #ef4444;">
                Error loading messages. Please try again.
            </div>
        `;
    }
}

// Create a message element
function createMessageElement(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message';
    
    const time = formatMessageTime(message.created_at);
    const isDeleted = message.is_deleted || false;
    const deletedBy = message.deleted_by;
    const isAdmin = currentUsername === ADMIN_USERNAME;
    
    // Build message actions dropdown
    const canDelete = isAdmin && !isDeleted;
    const messageAuthor = message.username;
    const isOwnMessage = message.username === currentUsername;
    
    // Build dropdown items
    let dropdownItems = '';
    
    // Chat with X option (always show, except for own messages)
    if (!isOwnMessage) {
        dropdownItems += `
            <button class="message-actions-dropdown-item" onclick="startChatWith('${escapeHtml(messageAuthor)}')">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
                Chat with ${escapeHtml(messageAuthor)}
            </button>
        `;
    }
    
    // Delete option (only if enabled)
    if (canDelete) {
        dropdownItems += `
            <button class="message-actions-dropdown-item delete-action" onclick="deleteMessage(${message.id})">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"></path>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                </svg>
                Delete
            </button>
        `;
    }
    
    // Only show actions menu if there are items
    let actionsMenu = '';
    if (dropdownItems) {
        actionsMenu = `
            <div class="message-actions">
                <button class="message-actions-btn" onclick="toggleMessageMenu(event, ${message.id})" title="More actions">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="1"></circle>
                        <circle cx="12" cy="5" r="1"></circle>
                        <circle cx="12" cy="19" r="1"></circle>
                    </svg>
                </button>
                <div class="message-actions-dropdown" id="message-dropdown-${message.id}">
                    ${dropdownItems}
                </div>
            </div>
        `;
    }
    
    // Build message content
    let mediaContent = '';
    // Don't show media for deleted messages
    if (!isDeleted && message.media_url && message.media_type) {
        const mediaFullUrl = `${API_BASE_URL.replace('/api', '')}${message.media_url}`;
        
        if (message.media_type === 'image') {
            mediaContent = `
                <div class="message-media">
                    <img src="${mediaFullUrl}" 
                         alt="Shared image" 
                         class="message-image"
                         loading="lazy">
                </div>
            `;
        } else if (message.media_type === 'video') {
            mediaContent = `
                <div class="message-media">
                    <video src="${mediaFullUrl}" 
                           class="message-video" 
                           controls
                           preload="metadata">
                        Your browser does not support the video tag.
                    </video>
                </div>
            `;
        } else if (message.media_type === 'file') {
            const fileName = message.original_filename || 'file';
            const fileExtension = getFileExtension(fileName);
            mediaContent = `
                <div class="message-file">
                    <div class="file-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                            <polyline points="14 2 14 8 20 8"/>
                        </svg>
                    </div>
                    <div class="file-info">
                        <span class="file-name">${escapeHtml(fileName)}</span>
                        <span class="file-type">${fileExtension.toUpperCase()} file</span>
                    </div>
                    <a href="${mediaFullUrl}" download="${escapeHtml(fileName)}" class="file-download-btn" title="Download">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                    </a>
                </div>
            `;
        }
    }
    
    let textContent = '';
    
    if (isDeleted) {
        // Show deleted message placeholder
        // If admin deleted their own message, show "deleted by user"
        // If admin deleted someone else's message, show "deleted by admin"
        // If user deleted their own message, show "deleted by user"
        const isAdminDeletedOwnMessage = deletedBy === 'admin' && message.username === 'admin';
        const isAdminDeletedOtherMessage = deletedBy === 'admin' && message.username !== 'admin';
        const deletedText = isAdminDeletedOtherMessage
            ? 'Message was deleted by admin'
            : 'Message was deleted by user';
        textContent = `<div class="message-text deleted-message">${deletedText}</div>`;
        messageDiv.classList.add('deleted');
    } else {
        textContent = message.message ? `<div class="message-text">${escapeHtml(message.message)}</div>` : '';
    }
    
    // Get first letter for avatar
    const firstLetter = message.username.charAt(0).toLowerCase();
    const iconClass = `icon-${firstLetter}`;
    
    messageDiv.innerHTML = `
        <div class="message-header">
            <div class="message-author">
                <div class="author-avatar ${iconClass}">${firstLetter.toUpperCase()}</div>
                <span class="message-username">${escapeHtml(message.username)}</span>
            </div>
            <span class="message-time">${time}</span>
            ${actionsMenu}
        </div>
        <div class="message-content">
            ${mediaContent}
            ${textContent}
        </div>
    `;
    
    return messageDiv;
}

// Delete a message (admin only)
async function deleteMessage(messageId) {
    closeAllMessageMenus();
    if (!confirm('Are you sure you want to delete this message?')) {
        return;
    }
    
    try {
        const response = await makeRequest(`/messages/${messageId}`, 'DELETE');
        
        if (response.status === 200) {
            // Reload messages to get updated deleted_by field
            await loadRoomMessages();
        } else {
            alert(response.data.error || 'Failed to delete message');
        }
    } catch (error) {
        console.error('Error deleting message:', error);
        alert('Failed to delete message. Please try again.');
    }
}

// Toggle message dropdown menu
function toggleMessageMenu(event, messageId) {
    event.stopPropagation();
    const dropdown = document.getElementById(`message-dropdown-${messageId}`);
    const isOpen = dropdown.classList.contains('show');
    
    // Close all other dropdowns first
    closeAllMessageMenus();
    
    // Toggle this dropdown
    if (!isOpen) {
        dropdown.classList.add('show');
    }
}

// Close all message dropdown menus
function closeAllMessageMenus() {
    document.querySelectorAll('.message-actions-dropdown.show').forEach(dropdown => {
        dropdown.classList.remove('show');
    });
}

// Start a private chat with a user (placeholder for future implementation)
function startChatWith(username) {
    closeAllMessageMenus();
    console.log(`Starting chat with ${username}`);
    // TODO: Implement private chat functionality
    alert(`Private chat with ${username} - Coming soon!`);
}

// Close dropdowns when clicking outside
document.addEventListener('click', function(event) {
    if (!event.target.closest('.message-actions')) {
        closeAllMessageMenus();
    }
});

// Format message time
function formatMessageTime(isoString) {
    if (!isoString) return '';
    
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) {
        return 'just now';
    } else if (diffMins < 60) {
        return `${diffMins}m ago`;
    } else if (diffHours < 24) {
        return `${diffHours}h ago`;
    } else if (diffDays < 7) {
        return `${diffDays}d ago`;
    } else {
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

// Get file extension
function getFileExtension(filename) {
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toast.className = 'toast ' + type;
    toastMessage.textContent = message;
    
    // Show toast
    toast.classList.remove('hidden');
    
    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Setup dropdown event listeners
function setupDropdownListeners() {
    // Toggle dropdown on button click
    document.querySelectorAll('.dropdown-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const username = btn.getAttribute('data-username');
            const dropdown = document.querySelector(`[data-dropdown="${username}"]`);
            const allDropdowns = document.querySelectorAll('.dropdown-menu');
            
            // Close all other dropdowns
            allDropdowns.forEach(menu => {
                if (menu !== dropdown) {
                    menu.classList.remove('show');
                }
            });
            
            // Toggle current dropdown
            if (dropdown) {
                dropdown.classList.toggle('show');
            }
        });
    });
    
    // Handle dropdown item clicks
    document.querySelectorAll('.dropdown-item').forEach(item => {
        item.addEventListener('click', async (e) => {
            e.stopPropagation();
            const action = item.getAttribute('data-action');
            const username = item.getAttribute('data-username');
            
            // Close dropdown
            const dropdown = item.closest('.dropdown-menu');
            if (dropdown) {
                dropdown.classList.remove('show');
            }
            
            if (action === 'mute') {
                const hours = parseInt(item.getAttribute('data-hours'));
                await handleMuteUser(username, hours);
            } else if (action === 'unmute') {
                await handleUnmuteUser(username);
            } else if (action === 'activate') {
                await handleActivateUser(username);
            } else if (action === 'deactivate') {
                await handleDeactivateUser(username);
            }
        });
    });
}

// Close dropdowns when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown')) {
        document.querySelectorAll('.dropdown-menu').forEach(menu => {
            menu.classList.remove('show');
        });
    }
});

// Handle mute user
async function handleMuteUser(username, hours) {
    try {
        const response = await makeRequest(`/users/${encodeURIComponent(username)}/mute`, 'POST', {
            hours: hours
        });
        
        if (response.status === 200) {
            showToast(`User ${username} muted for ${hours} hours`, 'success');
            // Reload users to show updated mute status
            loadRoomUsers();
        } else {
            showToast(response.data.error || 'Failed to mute user', 'error');
        }
    } catch (error) {
        console.error('Error muting user:', error);
        showToast('Error muting user', 'error');
    }
}

// Handle unmute user
async function handleUnmuteUser(username) {
    try {
        const response = await makeRequest(`/users/${encodeURIComponent(username)}/unmute`, 'POST');
        
        if (response.status === 200) {
            showToast(`User ${username} unmuted`, 'success');
            // Reload users to show updated mute status
            loadRoomUsers();
        } else {
            showToast(response.data.error || 'Failed to unmute user', 'error');
        }
    } catch (error) {
        console.error('Error unmuting user:', error);
        showToast('Error unmuting user', 'error');
    }
}

// Handle activate user
async function handleActivateUser(username) {
    if (!confirm(`Are you sure you want to activate ${username}? They will be able to access the system again.`)) {
        return;
    }
    
    try {
        const response = await makeRequest(`/users/${encodeURIComponent(username)}/activate`, 'POST');
        
        if (response.status === 200) {
            showToast(`User ${username} activated successfully`, 'success');
            // Reload users to show updated activation status
            loadRoomUsers();
        } else {
            showToast(response.data.error || 'Failed to activate user', 'error');
        }
    } catch (error) {
        console.error('Error activating user:', error);
        showToast('Error activating user', 'error');
    }
}

// Handle deactivate user
async function handleDeactivateUser(username) {
    if (!confirm(`Are you sure you want to deactivate ${username}? They will not be able to access the system until reactivated.`)) {
        return;
    }
    
    try {
        const response = await makeRequest(`/users/${encodeURIComponent(username)}/deactivate`, 'POST');
        
        if (response.status === 200) {
            showToast(`User ${username} deactivated successfully`, 'success');
            // Reload users to show updated activation status
            loadRoomUsers();
        } else {
            showToast(response.data.error || 'Failed to deactivate user', 'error');
        }
    } catch (error) {
        console.error('Error deactivating user:', error);
        showToast('Error deactivating user', 'error');
    }
}

// Make functions available globally (for backwards compatibility if needed)
window.handleMuteUser = handleMuteUser;
window.handleUnmuteUser = handleUnmuteUser;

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

