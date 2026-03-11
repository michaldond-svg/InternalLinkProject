// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';
const POLL_INTERVAL = 2000; // Poll every 2 seconds for new messages
const OLLAMA_API_URL = 'http://localhost:11434/api/chat';
const OLLAMA_MODEL = 'llama3.1:8b';
const SOCKET_URL = 'http://localhost:5000';

let currentUsername = null;
let lastMessageId = 0;
let pollInterval = null;
let isLoadingMessages = false;
let selectedMedia = null; // Store selected media file (image/video)
let selectedFile = null; // Store selected document file
let selectedFileType = null; // 'media' or 'file'

// Admin username constant
const ADMIN_USERNAME = 'admin';

// Admin room switching
let adminCurrentRoomId = null;
let allRooms = [];

// Socket.IO
let socket = null;
let currentRoomId = null;
let typingTimeout = null;
let isTyping = false;
let typingUsers = new Set(); // Track users who are typing

// Check authentication on page load
window.addEventListener('DOMContentLoaded', async () => {
    const token = sessionStorage.getItem('authToken');
    const username = sessionStorage.getItem('username');

    if (!token) {
        // No token, redirect to login
        window.location.href = '../login/login.html';
        return;
    }

    currentUsername = username;

    // Display username
    if (username) {
        document.getElementById('usernameDisplay').textContent = username;
    }

    // Show admin link only for admin user
    if (username === ADMIN_USERNAME) {
        const adminLink = document.getElementById('adminLink');
        if (adminLink) {
            adminLink.classList.remove('hidden');
        }
        // Setup admin room switching
        setupAdminRoomSwitcher();
    }

    // Verify token is still valid
    verifyToken(token);

    // Load user's room info (and for admin, load all rooms)
    loadUserRoom();

    // Load all messages (for offline users)
    // Note: For admin, this will be called after room is selected
    if (username !== ADMIN_USERNAME) {
        loadAllMessages();
    }

    // Start polling for new messages
    startPolling();

    // Setup message form
    setupMessageForm();

    // Setup media upload
    setupMediaUpload();

    // Setup file upload
    setupFileUpload();

    // Setup lightbox
    setupLightbox();

    // Check mute status
    checkMuteStatus();

    // Check mute status periodically (every minute)
    setInterval(checkMuteStatus, 60000);

    // Initialize socket connection
    initializeSocket();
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
            stopPolling();
            sessionStorage.removeItem('authToken');
            sessionStorage.removeItem('username');
            window.location.href = '../login/login.html';
        }
    } catch (error) {
        stopPolling();
        sessionStorage.removeItem('authToken');
        sessionStorage.removeItem('username');
        window.location.href = '../login/login.html';
    }
}

// Initialize Socket.IO connection
function initializeSocket() {
    const token = getAuthToken();
    if (!token) return;

    socket = io(SOCKET_URL, {
        auth: { token: token }
    });

    socket.on('connect', () => {
        console.log('Socket connected');
    });

    socket.on('disconnect', () => {
        console.log('Socket disconnected');
    });

    socket.on('user_typing', (data) => {
        if (data.username !== currentUsername) {
            typingUsers.add(data.username);
            updateTypingIndicator();
        }
    });

    socket.on('user_stopped_typing', (data) => {
        if (data.username !== currentUsername) {
            typingUsers.delete(data.username);
            updateTypingIndicator();
        }
    });
}

// Update typing indicator in UI
function updateTypingIndicator() {
    const messagesContainer = document.getElementById('chatMessages');
    let typingIndicator = messagesContainer.querySelector('.typing-indicator');

    if (typingUsers.size > 0) {
        const usernames = Array.from(typingUsers);
        let text = '';
        
        if (usernames.length === 1) {
            text = `${usernames[0]} is typing...`;
        } else if (usernames.length === 2) {
            text = `${usernames[0]} and ${usernames[1]} are typing...`;
        } else {
            text = `${usernames[0]} and ${usernames.length - 1} others are typing...`;
        }

        if (!typingIndicator) {
            typingIndicator = document.createElement('div');
            typingIndicator.className = 'typing-indicator';
            messagesContainer.appendChild(typingIndicator);
        }
        typingIndicator.textContent = text;
        scrollToBottom();
    } else {
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
}

// Join room for socket
function joinRoomSocket(roomId) {
    if (!socket || !socket.connected) return;
    
    // Leave previous room if any
    if (currentRoomId) {
        socket.emit('leave_room_chat', { room_id: currentRoomId });
    }
    
    currentRoomId = roomId;
    if (roomId) {
        socket.emit('join_room_chat', { room_id: roomId });
    }
}

// Load user's room info
async function loadUserRoom() {
    const roomBadge = document.getElementById('roomBadge');
    const roomNameEl = document.getElementById('roomName');

    if (!roomBadge || !roomNameEl) return;

    // For admin, load all rooms and allow switching
    if (currentUsername === ADMIN_USERNAME) {
        await loadAdminRooms();
        return;
    }

    try {
        const response = await makeRequest('/user/room');

        if (response.status === 200 && response.data.room) {
            const roomName = response.data.room.companyName;
            const roomId = response.data.room.id;
            roomNameEl.textContent = roomName;
            roomBadge.classList.remove('no-room');
            
            // Join room socket
            joinRoomSocket(roomId);
        } else {
            // User not in any room
            roomNameEl.textContent = 'No Room';
            roomBadge.classList.add('no-room');
            joinRoomSocket(null);
        }
    } catch (error) {
        console.error('Error loading room info:', error);
        roomNameEl.textContent = 'No Room';
        roomBadge.classList.add('no-room');
        joinRoomSocket(null);
    }
}

// Setup admin room switcher
function setupAdminRoomSwitcher() {
    const roomBadge = document.getElementById('roomBadge');
    const roomDropdown = document.getElementById('roomDropdown');
    const dropdownArrow = document.getElementById('roomDropdownArrow');

    if (!roomBadge || !roomDropdown) return;

    // Show dropdown arrow for admin
    if (dropdownArrow) {
        dropdownArrow.classList.remove('hidden');
    }

    // Make room badge clickable
    roomBadge.classList.add('admin-clickable');

    // Toggle dropdown on click
    roomBadge.addEventListener('click', (e) => {
        e.stopPropagation();
        roomDropdown.classList.toggle('hidden');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!roomDropdown.contains(e.target) && !roomBadge.contains(e.target)) {
            roomDropdown.classList.add('hidden');
        }
    });
}

// Load all rooms for admin
async function loadAdminRooms() {
    const roomBadge = document.getElementById('roomBadge');
    const roomNameEl = document.getElementById('roomName');
    const roomDropdownList = document.getElementById('roomDropdownList');

    try {
        const response = await makeRequest('/rooms');

        if (response.status === 200 && response.data.rooms) {
            allRooms = response.data.rooms;

            // Check if admin has a saved room in sessionStorage
            const savedRoomId = sessionStorage.getItem('adminCurrentRoomId');
            let selectedRoom = null;

            if (savedRoomId) {
                selectedRoom = allRooms.find(r => r.id === savedRoomId);
            }

            // If no saved room or saved room not found, use first room as default
            if (!selectedRoom && allRooms.length > 0) {
                selectedRoom = allRooms[0];
            }

            if (selectedRoom) {
                adminCurrentRoomId = selectedRoom.id;
                sessionStorage.setItem('adminCurrentRoomId', adminCurrentRoomId);
                roomNameEl.textContent = selectedRoom.companyName;
                roomBadge.classList.remove('no-room');
                // Update badge color based on room
                updateRoomBadgeColor(selectedRoom.companyName);
                
                // Join room socket
                joinRoomSocket(adminCurrentRoomId);
            } else {
                roomNameEl.textContent = 'No Rooms';
                roomBadge.classList.add('no-room');
                joinRoomSocket(null);
            }

            // Populate dropdown
            if (roomDropdownList) {
                roomDropdownList.innerHTML = '';
                allRooms.forEach(room => {
                    const item = document.createElement('div');
                    item.className = 'room-dropdown-item' + (room.id === adminCurrentRoomId ? ' active' : '');
                    const firstLetter = room.companyName.charAt(0).toLowerCase();
                    const iconClass = `icon-${firstLetter}`;
                    item.innerHTML = `
                        <div class="room-item-icon ${iconClass}">${room.companyName.charAt(0).toUpperCase()}</div>
                        <span class="room-item-name">${escapeHtml(room.companyName)}</span>
                    `;
                    item.addEventListener('click', () => switchAdminRoom(room));
                    roomDropdownList.appendChild(item);
                });
            }

            // Now load messages for the selected room
            loadAllMessages();
            startPolling();
        }
    } catch (error) {
        console.error('Error loading rooms:', error);
        roomNameEl.textContent = 'Error';
        roomBadge.classList.add('no-room');
    }
}

// Switch admin to a different room
function switchAdminRoom(room) {
    const roomBadge = document.getElementById('roomBadge');
    const roomNameEl = document.getElementById('roomName');
    const roomDropdown = document.getElementById('roomDropdown');
    const roomDropdownList = document.getElementById('roomDropdownList');

    // Update current room
    adminCurrentRoomId = room.id;
    sessionStorage.setItem('adminCurrentRoomId', adminCurrentRoomId);

    // Update UI
    roomNameEl.textContent = room.companyName;
    roomBadge.classList.remove('no-room');

    // Update badge color based on room
    updateRoomBadgeColor(room.companyName);
    
    // Join room socket
    joinRoomSocket(adminCurrentRoomId);

    // Update dropdown active state
    if (roomDropdownList) {
        const items = roomDropdownList.querySelectorAll('.room-dropdown-item');
        items.forEach(item => {
            const name = item.querySelector('.room-item-name').textContent;
            if (name === room.companyName) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    // Close dropdown
    if (roomDropdown) {
        roomDropdown.classList.add('hidden');
    }

    // Reset message state and reload
    lastMessageId = 0;
    loadAllMessages();
}

// Update room badge color based on room name
function updateRoomBadgeColor(roomName) {
    const roomBadge = document.getElementById('roomBadge');
    const roomIcon = roomBadge.querySelector('.room-icon');

    if (!roomBadge || !roomIcon) return;

    // Remove any existing room color classes
    roomBadge.className = roomBadge.className.replace(/\broom-color-[a-z]\b/g, '');

    // Add new color class based on first letter
    const firstLetter = roomName.charAt(0).toLowerCase();
    roomBadge.classList.add(`room-color-${firstLetter}`);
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
            stopPolling();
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

// Upload media file (image/video) with optional message
async function uploadMedia(file, messageText = '') {
    const token = getAuthToken();
    if (!token) {
        window.location.href = '../login/login.html';
        return { status: 401, data: { error: "Not authenticated" } };
    }

    const formData = new FormData();
    formData.append('media', file);
    if (messageText) {
        formData.append('message', messageText);
    }
    // For admin, include the selected room
    if (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) {
        formData.append('roomId', adminCurrentRoomId);
    }

    try {
        const response = await fetch(`${API_BASE_URL}/messages/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const result = await response.json();

        if (response.status === 401) {
            stopPolling();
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

// Upload document file with optional message - dedicated file upload method
async function uploadFile(file, messageText = '') {
    const token = getAuthToken();
    if (!token) {
        window.location.href = '../login/login.html';
        return { status: 401, data: { error: "Not authenticated" } };
    }

    const formData = new FormData();
    formData.append('file', file);
    if (messageText) {
        formData.append('message', messageText);
    }
    // For admin, include the selected room
    if (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) {
        formData.append('roomId', adminCurrentRoomId);
    }

    console.log('Uploading file:', file.name, 'Size:', file.size, 'Type:', file.type);

    try {
        const response = await fetch(`${API_BASE_URL}/messages/upload-file`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const result = await response.json();
        console.log('Upload response:', response.status, result);

        if (response.status === 401) {
            stopPolling();
            sessionStorage.removeItem('authToken');
            sessionStorage.removeItem('username');
            window.location.href = '../login/login.html';
            return { status: 401, data: result };
        }

        return { status: response.status, data: result };
    } catch (error) {
        console.error('Upload error:', error);
        return { status: 0, data: { error: error.message } };
    }
}

// Load all messages (for offline users)
async function loadAllMessages() {
    if (isLoadingMessages) return;

    isLoadingMessages = true;
    const messagesContainer = document.getElementById('chatMessages');

    try {
        // For admin, load messages for the selected room
        let endpoint = '/messages';
        if (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) {
            endpoint = `/rooms/${adminCurrentRoomId}/messages`;
        }

        const response = await makeRequest(endpoint);

        if (response.status === 200 && response.data.messages) {
            messagesContainer.innerHTML = '';

            if (response.data.messages.length === 0) {
                messagesContainer.innerHTML = `
                    <div class="empty-state">
                        <p>No messages yet. Be the first to say something!</p>
                    </div>
                `;
            } else {
                response.data.messages.forEach(msg => {
                    addMessageToUI(msg, false);
                    lastMessageId = Math.max(lastMessageId, msg.id);
                });
                scrollToBottom();
            }
        } else {
            messagesContainer.innerHTML = `
                <div class="empty-state">
                    <p>Error loading messages. Please refresh the page.</p>
                </div>
            `;
        }
    } catch (error) {
        messagesContainer.innerHTML = `
            <div class="empty-state">
                <p>Error loading messages. Please refresh the page.</p>
            </div>
        `;
    } finally {
        isLoadingMessages = false;
    }
}

// Poll for new messages
async function pollForNewMessages() {
    if (isLoadingMessages) return;

    try {
        // For admin, poll messages for the selected room
        let endpoint = '/messages';
        if (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) {
            endpoint = `/rooms/${adminCurrentRoomId}/messages`;
        }

        const response = await makeRequest(endpoint);

        if (response.status === 200 && response.data.messages) {
            const messages = response.data.messages;
            const newMessages = messages.filter(msg => msg.id > lastMessageId);

            if (newMessages.length > 0) {
                newMessages.forEach(msg => {
                    addMessageToUI(msg, true);
                    lastMessageId = Math.max(lastMessageId, msg.id);
                });
                scrollToBottom();
            }
        }
    } catch (error) {
        console.error('Error polling for messages:', error);
    }
}

// Start polling for new messages
function startPolling() {
    if (pollInterval) {
        clearInterval(pollInterval);
    }
    pollInterval = setInterval(pollForNewMessages, POLL_INTERVAL);
}

// Stop polling
function stopPolling() {
    if (pollInterval) {
        clearInterval(pollInterval);
        pollInterval = null;
    }
}

// Handle typing indicator
function handleTyping() {
    if (!socket || !socket.connected || !currentRoomId) return;
    
    // Clear existing timeout
    if (typingTimeout) {
        clearTimeout(typingTimeout);
    }
    
    // If not already typing, emit typing_start
    if (!isTyping) {
        isTyping = true;
        socket.emit('typing_start', { room_id: currentRoomId });
    }
    
    // Set timeout to stop typing after 3 seconds of inactivity
    typingTimeout = setTimeout(() => {
        if (isTyping) {
            isTyping = false;
            socket.emit('typing_stop', { room_id: currentRoomId });
        }
    }, 3000);
}

// Stop typing indicator
function stopTyping() {
    if (!socket || !socket.connected || !currentRoomId) return;
    
    if (typingTimeout) {
        clearTimeout(typingTimeout);
        typingTimeout = null;
    }
    
    if (isTyping) {
        isTyping = false;
        socket.emit('typing_stop', { room_id: currentRoomId });
    }
}

// Add message to UI
function addMessageToUI(message, animate = true) {
    const messagesContainer = document.getElementById('chatMessages');

    // Remove empty state if it exists
    const emptyState = messagesContainer.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }

    // Remove loading indicator if it exists
    const loadingIndicator = messagesContainer.querySelector('.loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.remove();
    }

    // Check if message already exists in DOM (to avoid duplicates)
    const existingMessage = messagesContainer.querySelector(`[data-message-id="${message.id}"]`);
    if (existingMessage) {
        // Update existing message
        existingMessage.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${message.username === currentUsername ? 'own-message' : ''}`;
    messageDiv.setAttribute('data-message-id', message.id);
    if (!animate) {
        messageDiv.style.animation = 'none';
    }

    const time = formatTime(message.created_at);
    const isOwnMessage = message.username === currentUsername;
    const isDeleted = message.is_deleted || false;
    const isAdmin = currentUsername === ADMIN_USERNAME;
    const deletedBy = message.deleted_by;

    // Build message actions dropdown
    const canDelete = !isDeleted && (isOwnMessage || isAdmin);
    const messageAuthor = message.username;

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
        // Normal message content
        if (message.media_url && message.media_type) {
            const mediaFullUrl = `${API_BASE_URL.replace('/api', '')}${message.media_url}`;

            if (message.media_type === 'image') {
                mediaContent = `
                    <div class="message-media">
                        <img src="${mediaFullUrl}" 
                             alt="Shared image" 
                             class="message-image"
                             onclick="openLightbox('${mediaFullUrl}')"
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
                // File message - show filename with download button
                const fileName = message.original_filename || getFileNameFromUrl(message.media_url);
                const fileExtension = getFileExtension(fileName);
                mediaContent = `
                    <div class="message-file">
                        <div class="file-icon ${fileExtension}">
                            ${getFileIcon(fileExtension)}
                        </div>
                        <div class="file-info">
                            <span class="file-name" title="${escapeHtml(fileName)}">${escapeHtml(fileName)}</span>
                            <span class="file-type">${fileExtension.toUpperCase()} file</span>
                        </div>
                        <a href="${mediaFullUrl}" download="${escapeHtml(fileName)}" class="file-download-btn" title="Download">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                <polyline points="7 10 12 15 17 10"/>
                                <line x1="12" y1="15" x2="12" y2="3"/>
                            </svg>
                        </a>
                    </div>
                `;
            }
        }

        textContent = message.message ? `<div class="message-text">${escapeHtml(message.message)}</div>` : '';
    }

    // Get avatar URL or use default - check both avatar_url and avatarUrl for compatibility
    const avatarUrl = message.avatar_url || message.avatarUrl || null;
    let avatarHtml = '';
    let avatarPlaceholder = '';

    if (avatarUrl && avatarUrl.trim() !== '') {
        const fullAvatarUrl = avatarUrl.startsWith('http') ? avatarUrl : `http://localhost:5000${avatarUrl}`;
        avatarHtml = `<img src="${fullAvatarUrl}" alt="${escapeHtml(message.username)}" class="message-avatar" onerror="this.style.display='none'; const placeholder = this.parentElement.querySelector('.message-avatar-placeholder'); if(placeholder) placeholder.style.display='flex';">`;
        avatarPlaceholder = `<div class="message-avatar-placeholder" style="display:none;">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
            </svg>
        </div>`;
    } else {
        avatarPlaceholder = `<div class="message-avatar-placeholder">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
            </svg>
        </div>`;
    }

    messageDiv.innerHTML = `
        <div class="message-wrapper">
            <div class="message-avatar-container">
                ${avatarHtml}
                ${avatarPlaceholder}
            </div>
            <div class="message-body">
                <div class="message-header">
                    <span class="message-username">${escapeHtml(message.username)}</span>
                    <span class="message-time">${time}</span>
                    ${actionsMenu}
                </div>
                <div class="message-content">
                    ${mediaContent}
                    ${textContent}
                </div>
            </div>
        </div>
    `;

    messagesContainer.appendChild(messageDiv);
}

// Delete a message
async function deleteMessage(messageId) {
    closeAllMessageMenus();
    if (!confirm('Are you sure you want to delete this message?')) {
        return;
    }

    try {
        const response = await makeRequest(`/messages/${messageId}`, 'DELETE');

        if (response.status === 200) {
            // Reload messages to get updated deleted_by field
            await loadAllMessages();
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

// Start a private chat with a user
function startChatWith(username) {
    closeAllMessageMenus();
    // Store the username to chat with and redirect to chats page
    sessionStorage.setItem('chatWithUser', username);
    window.location.href = '../chats/chats.html';
}

// Close dropdowns when clicking outside
document.addEventListener('click', function (event) {
    if (!event.target.closest('.message-actions')) {
        closeAllMessageMenus();
    }
});

// Format time
function formatTime(isoString) {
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
        return date.toLocaleDateString();
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Get filename from URL
function getFileNameFromUrl(url) {
    const parts = url.split('/');
    return parts[parts.length - 1] || 'file';
}

// Get file extension
function getFileExtension(filename) {
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

// Get file icon SVG based on extension
function getFileIcon(extension) {
    const icons = {
        pdf: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <path d="M10 12h4"/>
            <path d="M10 16h4"/>
        </svg>`,
        doc: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>`,
        docx: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>`,
        xls: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <rect x="8" y="12" width="8" height="6" rx="1"/>
        </svg>`,
        xlsx: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <rect x="8" y="12" width="8" height="6" rx="1"/>
        </svg>`,
        zip: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            <line x1="12" y1="11" x2="12" y2="17"/>
            <line x1="9" y1="14" x2="15" y2="14"/>
        </svg>`,
        txt: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <line x1="10" y1="9" x2="8" y2="9"/>
        </svg>`
    };

    // Default file icon
    const defaultIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
    </svg>`;

    return icons[extension] || defaultIcon;
}

// Scroll to bottom of messages
function scrollToBottom() {
    const messagesContainer = document.getElementById('chatMessages');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Setup media upload (images/videos)
function setupMediaUpload() {
    const mediaInput = document.getElementById('mediaInput');
    const removeMediaBtn = document.getElementById('removeMedia');

    if (!mediaInput) return;

    mediaInput.addEventListener('change', function (e) {
        console.log('Media change event fired');

        const file = this.files && this.files[0];
        if (!file) return;

        console.log('Media selected:', file.name, 'Size:', file.size, 'Type:', file.type);

        // Check file size (16MB max)
        if (file.size > 16 * 1024 * 1024) {
            alert('File is too large. Maximum size is 16MB.');
            this.value = '';
            return;
        }

        // Clear any existing file selection and reset file input
        const fileInput = document.getElementById('fileInput');
        if (fileInput) fileInput.value = '';
        selectedFile = null;

        // Set selected media
        selectedMedia = file;
        selectedFileType = 'media';

        // Update UI
        const mediaPreview = document.getElementById('mediaPreview');
        const previewImage = document.getElementById('previewImage');
        const previewVideo = document.getElementById('previewVideo');
        const previewFile = document.getElementById('previewFile');
        const sendBtn = document.getElementById('sendBtn');

        // Hide file preview
        if (previewFile) previewFile.style.display = 'none';

        // Show image or video preview
        const fileUrl = URL.createObjectURL(file);

        if (file.type.startsWith('image/')) {
            if (previewImage) {
                previewImage.src = fileUrl;
                previewImage.style.display = 'block';
            }
            if (previewVideo) previewVideo.style.display = 'none';
        } else if (file.type.startsWith('video/')) {
            if (previewVideo) {
                previewVideo.src = fileUrl;
                previewVideo.style.display = 'block';
            }
            if (previewImage) previewImage.style.display = 'none';
        }

        if (mediaPreview) mediaPreview.classList.remove('hidden');
        if (sendBtn) sendBtn.disabled = false;

        console.log('Media preview updated successfully');
    });

    if (removeMediaBtn) {
        removeMediaBtn.addEventListener('click', () => {
            clearMediaPreview();
        });
    }
}

// Setup file upload (documents, PDFs, etc.)
function setupFileUpload() {
    const fileInput = document.getElementById('fileInput');

    if (!fileInput) {
        console.error('File input not found');
        return;
    }

    fileInput.addEventListener('change', function (e) {
        console.log('File change event fired');

        const file = this.files && this.files[0];
        if (!file) {
            console.log('No file in input');
            return;
        }

        console.log('File selected:', file.name, 'Size:', file.size, 'Type:', file.type);

        // Check file size (16MB max)
        if (file.size > 16 * 1024 * 1024) {
            alert('File is too large. Maximum size is 16MB.');
            this.value = '';
            return;
        }

        // Clear any existing media selection and reset media input
        const mediaInput = document.getElementById('mediaInput');
        if (mediaInput) mediaInput.value = '';
        selectedMedia = null;

        // Set selected file
        selectedFile = file;
        selectedFileType = 'file';

        // Update UI
        const mediaPreview = document.getElementById('mediaPreview');
        const previewImage = document.getElementById('previewImage');
        const previewVideo = document.getElementById('previewVideo');
        const previewFile = document.getElementById('previewFile');
        const previewFileName = document.getElementById('previewFileName');
        const sendBtn = document.getElementById('sendBtn');

        // Hide image/video previews
        if (previewImage) {
            previewImage.style.display = 'none';
            previewImage.src = '';
        }
        if (previewVideo) {
            previewVideo.style.display = 'none';
            previewVideo.src = '';
        }

        // Show file preview
        if (previewFile) previewFile.style.display = 'flex';
        if (previewFileName) previewFileName.textContent = file.name;

        if (mediaPreview) mediaPreview.classList.remove('hidden');
        if (sendBtn) sendBtn.disabled = false;

        console.log('File preview updated successfully');
    });
}

// Clear media preview
function clearMediaPreview() {
    const mediaInput = document.getElementById('mediaInput');
    const fileInput = document.getElementById('fileInput');
    const mediaPreview = document.getElementById('mediaPreview');
    const previewImage = document.getElementById('previewImage');
    const previewVideo = document.getElementById('previewVideo');
    const previewFile = document.getElementById('previewFile');
    const previewFileName = document.getElementById('previewFileName');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');

    selectedMedia = null;
    selectedFile = null;
    selectedFileType = null;

    if (mediaInput) mediaInput.value = '';
    if (fileInput) fileInput.value = '';

    previewImage.src = '';
    previewVideo.src = '';
    previewImage.style.display = 'none';
    previewVideo.style.display = 'none';

    if (previewFile) previewFile.style.display = 'none';
    if (previewFileName) previewFileName.textContent = '';

    mediaPreview.classList.add('hidden');

    // Update send button state
    if (messageInput.value.trim().length === 0) {
        sendBtn.disabled = true;
    }
}

// Setup lightbox
function setupLightbox() {
    const lightbox = document.getElementById('imageLightbox');
    const closeLightbox = document.getElementById('closeLightbox');

    if (!lightbox || !closeLightbox) return;

    closeLightbox.addEventListener('click', () => {
        lightbox.classList.add('hidden');
    });

    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) {
            lightbox.classList.add('hidden');
        }
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) {
            lightbox.classList.add('hidden');
        }
    });
}

// Open lightbox with image
function openLightbox(imageUrl) {
    const lightbox = document.getElementById('imageLightbox');
    const lightboxImage = document.getElementById('lightboxImage');

    if (!lightbox || !lightboxImage) return;

    lightboxImage.src = imageUrl;
    lightbox.classList.remove('hidden');
}

// Setup message form
function setupMessageForm() {
    const messageForm = document.getElementById('messageForm');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');

    if (!messageForm || !messageInput || !sendBtn) {
        console.error('Message form elements not found');
        return;
    }

    // Focus input on load
    messageInput.focus();

    // Auto-resize textarea
    messageInput.addEventListener('input', function () {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 150) + 'px';
    });

    // Handle form submission
    messageForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await sendMessage();
    });

    // Allow Enter to send (Shift+Enter for new line)
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Enable/disable send button based on input
    messageInput.addEventListener('input', function () {
        const hasText = this.value.trim().length > 0;
        const hasMediaOrFile = selectedMedia !== null || selectedFile !== null;
        sendBtn.disabled = !hasText && !hasMediaOrFile;

        // Hide moderation error when user starts typing
        hideModerationError();
        
        // Handle typing indicator
        handleTyping();
    });

    // Initial state
    sendBtn.disabled = true;
}

// Show moderation error label
function showModerationError() {
    // Try to find the element
    const errorLabel = document.getElementById('moderationError');

    if (!errorLabel) {
        // If element doesn't exist, log error and show alert as fallback
        console.error('Moderation error label element not found in DOM');
        alert('Your message contains inappropriate content and cannot be sent. Please revise your message.');
        return;
    }

    // Remove hidden class to show the label (CSS will handle display: flex)
    errorLabel.classList.remove('hidden');

    // Force a reflow to ensure the change is applied
    void errorLabel.offsetHeight;

    // Scroll the error label into view after a brief delay
    setTimeout(() => {
        errorLabel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
}

// Hide moderation error label
function hideModerationError() {
    const errorLabel = document.getElementById('moderationError');
    if (errorLabel) {
        errorLabel.classList.add('hidden');
    }
}

// Check message content using Ollama moderation - keeps retrying until Ollama responds
async function checkMessageContent(messageText, updateStatus = null) {
    // Disabled for now
    return true;

    if (!messageText || messageText.trim().length === 0) {
        return true; // Empty messages are allowed
    }

    const moderationPrompt = `You are a content moderation filter.

Decide if the following text is ALLOWED.

You MUST return ONLY the single word "true" or "false" with no other text, no explanation, no punctuation, nothing else.

Rules:
- Return "true" ONLY if the text is completely appropriate and allowed
- Return "false" if the text contains ANY of the following:
  * harassment or insults
  * hate speech
  * threats or violence
  * sexual or explicit content
  * encouragement of self-harm or suicide
  * scams or spam

If you are unsure, return "false".

Text to check: "${messageText}"

Your response (ONLY "true" or "false"):`;

    const RETRY_DELAY = 3000; // 3 seconds between retries
    let attempt = 0;

    while (true) {
        attempt++;

        try {
            // Update status if callback provided
            if (updateStatus) {
                if (attempt === 1) {
                    updateStatus('Checking...');
                } else {
                    updateStatus(`Waiting for moderation service... (attempt ${attempt})`);
                }
            }

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

            const response = await fetch(OLLAMA_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: OLLAMA_MODEL,
                    messages: [
                        {
                            role: 'user',
                            content: moderationPrompt
                        }
                    ],
                    stream: false
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                console.error(`Ollama API error (attempt ${attempt}):`, response.status, response.statusText);
                // Retry on server error
                console.log(`Retrying in ${RETRY_DELAY / 1000}s...`);
                await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
                continue;
            }

            const data = await response.json();

            // Handle different possible response structures
            let content = '';
            if (data.message?.content) {
                content = data.message.content;
            } else if (data.content) {
                content = data.content;
            } else if (typeof data === 'string') {
                content = data;
            }

            content = content.trim();
            const result = content.toLowerCase();

            // Log the full response for debugging
            console.log('Ollama moderation - Full response:', data);
            console.log('Ollama moderation - Extracted content:', content);
            console.log('Ollama moderation - Lowercase result:', result);

            // Check if the response contains "false" anywhere (block the message)
            if (result.includes('false')) {
                console.log('Message BLOCKED: response contains "false"');
                return false;
            }

            // Extract the first word from the response
            const firstWord = result.split(/\s+/)[0];

            // Only allow if the first word is exactly "true"
            const isAllowed = firstWord === 'true';

            if (isAllowed) {
                console.log('Message ALLOWED: first word is "true"');
            } else {
                console.log('Message BLOCKED: first word is not "true" (got:', firstWord, ')');
            }

            return isAllowed;

        } catch (error) {
            console.error(`Error checking message content (attempt ${attempt}):`, error.message);

            // Keep retrying - don't give up
            console.log(`Ollama not responding. Retrying in ${RETRY_DELAY / 1000}s...`);
            await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
            // Continue the loop to retry
        }
    }
}

// Send message function
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');

    if (!messageInput || !sendBtn) {
        return;
    }

    const messageText = messageInput.value.trim();
    const hasMedia = selectedMedia !== null;
    const hasFile = selectedFile !== null;

    if (!messageText && !hasMedia && !hasFile) {
        messageInput.focus();
        return;
    }

    // Disable send button and input
    sendBtn.disabled = true;
    messageInput.disabled = true;

    // Check message content if there's text - this will wait for Ollama to respond
    if (messageText) {
        // Status update callback to show progress
        const updateStatus = (status) => {
            sendBtn.textContent = status;
        };

        updateStatus('Checking...');

        const isAllowed = await checkMessageContent(messageText, updateStatus);

        if (!isAllowed) {
            // Show moderation error label
            setTimeout(() => {
                showModerationError();
            }, 100);
            sendBtn.disabled = false;
            sendBtn.textContent = 'Send';
            messageInput.disabled = false;
            messageInput.focus();
            return;
        }
    }

    // Moderation passed - now send the message
    sendBtn.textContent = 'Sending...';

    try {
        let response;

        if (hasMedia && selectedFileType === 'media') {
            // Upload media (image/video) with optional message
            response = await uploadMedia(selectedMedia, messageText);
        } else if (hasFile && selectedFileType === 'file') {
            // Upload file (document) with optional message - using new dedicated method
            response = await uploadFile(selectedFile, messageText);
        } else {
            // Send text-only message
            const messageData = { message: messageText };
            // For admin, include the selected room
            if (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) {
                messageData.roomId = adminCurrentRoomId;
            }
            response = await makeRequest('/messages', 'POST', messageData);
        }

        if (response.status === 201) {
            // Message sent successfully
            messageInput.value = '';
            messageInput.style.height = 'auto';
            clearMediaPreview();

            // Hide moderation error if it was shown
            hideModerationError();
            
            // Stop typing indicator
            stopTyping();

            // The message will appear via polling, but we can add it immediately for better UX
            if (response.data && response.data.id) {
                addMessageToUI(response.data, true);
                lastMessageId = Math.max(lastMessageId, response.data.id);
                scrollToBottom();
            }

            // Refocus input for next message
            messageInput.focus();
        } else {
            const errorMsg = response.data?.error || 'Failed to send message. Please try again.';
            alert(errorMsg);
            messageInput.focus();
        }
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Network error. Please check your connection and try again.');
        messageInput.focus();
    } finally {
        // Re-enable input and button
        messageInput.disabled = false;
        sendBtn.disabled = false;
        sendBtn.textContent = 'Send';

        // Update button state based on input
        const hasText = messageInput.value.trim().length > 0;
        const hasMediaOrFile = selectedMedia !== null || selectedFile !== null;
        if (!hasText && !hasMediaOrFile) {
            sendBtn.disabled = true;
        }
    }
}

// Logout functionality
document.getElementById('logoutBtn').addEventListener('click', async () => {
    stopPolling();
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

// Stop polling when page is hidden
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        stopPolling();
    } else {
        startPolling();
        // Also check for new messages immediately
        pollForNewMessages();
    }
});

// Clean up on page unload
window.addEventListener('beforeunload', () => {
    stopPolling();
    stopTyping();
    if (socket) {
        socket.disconnect();
    }
});

// Check mute status
async function checkMuteStatus() {
    try {
        const response = await makeRequest('/user/mute-status');

        if (response.status === 200 && response.data) {
            const { is_muted, muted_until } = response.data;

            if (is_muted && muted_until) {
                // User is muted - disable input and show warning
                const messageInput = document.getElementById('messageInput');
                const sendBtn = document.getElementById('sendBtn');
                const mediaInput = document.getElementById('mediaInput');
                const fileInput = document.getElementById('fileInput');
                const muteWarning = document.getElementById('muteWarning');
                const muteUntilTime = document.getElementById('muteUntilTime');

                // Disable inputs
                if (messageInput) {
                    messageInput.disabled = true;
                    messageInput.placeholder = 'You are muted and cannot send messages';
                }
                if (sendBtn) sendBtn.disabled = true;
                if (mediaInput) mediaInput.disabled = true;
                if (fileInput) fileInput.disabled = true;

                // Show mute warning
                if (muteWarning) {
                    muteWarning.classList.remove('hidden');
                    // Format the mute until time
                    const muteDate = new Date(muted_until);
                    const formattedTime = muteDate.toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    if (muteUntilTime) {
                        muteUntilTime.textContent = formattedTime;
                    }
                }
            } else {
                // User is not muted - enable input and hide warning
                const messageInput = document.getElementById('messageInput');
                const sendBtn = document.getElementById('sendBtn');
                const mediaInput = document.getElementById('mediaInput');
                const fileInput = document.getElementById('fileInput');
                const muteWarning = document.getElementById('muteWarning');

                // Enable inputs
                if (messageInput) {
                    messageInput.disabled = false;
                    messageInput.placeholder = 'Type your message here...';
                }
                if (sendBtn) {
                    // Re-enable send button based on input state
                    const hasText = messageInput.value.trim().length > 0;
                    const hasMediaOrFile = selectedMedia !== null || selectedFile !== null;
                    sendBtn.disabled = !hasText && !hasMediaOrFile;
                }
                if (mediaInput) mediaInput.disabled = false;
                if (fileInput) fileInput.disabled = false;

                // Hide mute warning
                if (muteWarning) {
                    muteWarning.classList.add('hidden');
                }
            }
        }
    } catch (error) {
        console.error('Error checking mute status:', error);
    }
}

// Make openLightbox available globally
window.openLightbox = openLightbox;
