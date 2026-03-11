// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';
const POLL_INTERVAL = 2000;
const SOCKET_URL = 'http://localhost:5000';

let currentUsername = null;
let currentConversationId = null;
let lastMessageId = 0;
let pollInterval = null;
let conversations = [];
let roomUsers = [];

// Socket.IO
let socket = null;
let typingTimeout = null;
let isTyping = false;
let partnerTyping = false;

// Check authentication on page load
window.addEventListener('DOMContentLoaded', async () => {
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
    await verifyToken(token);
    
    // Load conversations
    await loadConversations();
    
    // Setup event listeners
    setupEventListeners();
    
    // Check for pre-selected user (from home page)
    checkPreSelectedUser();
    
    // Start polling
    startPolling();
    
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

// Get auth token
function getAuthToken() {
    return sessionStorage.getItem('authToken');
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
        if (data.conversation_id === currentConversationId && data.username !== currentUsername) {
            partnerTyping = true;
            updateTypingIndicator();
        }
    });

    socket.on('user_stopped_typing', (data) => {
        if (data.conversation_id === currentConversationId && data.username !== currentUsername) {
            partnerTyping = false;
            updateTypingIndicator();
        }
    });
}

// Update typing indicator in UI
function updateTypingIndicator() {
    const messagesContainer = document.getElementById('chatMessages');
    let typingIndicator = messagesContainer.querySelector('.typing-indicator');

    if (partnerTyping) {
        const conversation = conversations.find(c => c.id === currentConversationId);
        const partnerName = conversation ? conversation.partner_username : 'Someone';
        
        if (!typingIndicator) {
            typingIndicator = document.createElement('div');
            typingIndicator.className = 'typing-indicator';
            messagesContainer.appendChild(typingIndicator);
        }
        typingIndicator.textContent = `${partnerName} is typing...`;
        scrollToBottom();
    } else {
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
}

// Join conversation for socket
function joinConversationSocket(conversationId) {
    if (!socket || !socket.connected) return;
    
    // Leave previous conversation if any
    if (currentConversationId) {
        socket.emit('leave_conversation', { conversation_id: currentConversationId });
    }
    
    if (conversationId) {
        socket.emit('join_conversation', { conversation_id: conversationId });
    }
}

// Handle typing indicator
function handleTyping() {
    if (!socket || !socket.connected || !currentConversationId) return;
    
    // Clear existing timeout
    if (typingTimeout) {
        clearTimeout(typingTimeout);
    }
    
    // If not already typing, emit typing_start
    if (!isTyping) {
        isTyping = true;
        socket.emit('typing_start', { conversation_id: currentConversationId });
    }
    
    // Set timeout to stop typing after 3 seconds of inactivity
    typingTimeout = setTimeout(() => {
        if (isTyping) {
            isTyping = false;
            socket.emit('typing_stop', { conversation_id: currentConversationId });
        }
    }, 3000);
}

// Stop typing indicator
function stopTyping() {
    if (!socket || !socket.connected || !currentConversationId) return;
    
    if (typingTimeout) {
        clearTimeout(typingTimeout);
        typingTimeout = null;
    }
    
    if (isTyping) {
        isTyping = false;
        socket.emit('typing_stop', { conversation_id: currentConversationId });
    }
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

// Load conversations
async function loadConversations() {
    const conversationsList = document.getElementById('conversationsList');
    
    try {
        const response = await makeRequest('/conversations');
        
        if (response.status === 200 && response.data.conversations) {
            conversations = response.data.conversations;
            renderConversations();
        } else {
            conversationsList.innerHTML = `
                <div class="empty-conversations">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                    <p>No conversations yet</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading conversations:', error);
        conversationsList.innerHTML = `
            <div class="empty-conversations">
                <p>Error loading conversations</p>
            </div>
        `;
    }
}

// Render conversations list
function renderConversations() {
    const conversationsList = document.getElementById('conversationsList');
    
    if (conversations.length === 0) {
        conversationsList.innerHTML = `
            <div class="empty-conversations">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <p>No conversations yet</p>
            </div>
        `;
        return;
    }
    
    conversationsList.innerHTML = conversations.map(conv => {
        const isActive = conv.id === currentConversationId;
        const avatarHtml = conv.partner_avatar 
            ? `<img src="${conv.partner_avatar.startsWith('http') ? conv.partner_avatar : 'http://localhost:5000' + conv.partner_avatar}" alt="${conv.partner_username}">`
            : `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
        
        return `
            <div class="conversation-item ${isActive ? 'active' : ''}" onclick="selectConversation('${conv.id}')">
                <div class="conv-avatar">${avatarHtml}</div>
                <div class="conv-details">
                    <div class="conv-header">
                        <span class="conv-name">${escapeHtml(conv.partner_username)}</span>
                        <span class="conv-time">${formatTime(conv.last_message_at)}</span>
                    </div>
                    <div class="conv-preview">${conv.last_message ? escapeHtml(conv.last_message) : 'No messages yet'}</div>
                </div>
                ${conv.unread_count > 0 ? `<span class="conv-unread-badge">${conv.unread_count}</span>` : ''}
            </div>
        `;
    }).join('');
}

// Select a conversation
async function selectConversation(conversationId) {
    currentConversationId = conversationId;
    lastMessageId = 0;
    
    // Update UI
    const chatEmptyState = document.getElementById('chatEmptyState');
    const activeChat = document.getElementById('activeChat');
    const sidebar = document.getElementById('sidebar');
    
    chatEmptyState.classList.add('hidden');
    activeChat.classList.remove('hidden');
    
    // On mobile, hide sidebar
    if (window.innerWidth <= 768) {
        sidebar.classList.add('hidden-mobile');
    }
    
    // Update active state in conversations list
    renderConversations();
    
    // Load conversation details
    const conversation = conversations.find(c => c.id === conversationId);
    if (conversation) {
        document.getElementById('partnerName').textContent = conversation.partner_username;
        
        const partnerAvatar = document.getElementById('partnerAvatar');
        if (conversation.partner_avatar) {
            const avatarUrl = conversation.partner_avatar.startsWith('http') 
                ? conversation.partner_avatar 
                : 'http://localhost:5000' + conversation.partner_avatar;
            partnerAvatar.innerHTML = `<img src="${avatarUrl}" alt="${conversation.partner_username}">`;
        } else {
            partnerAvatar.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                </svg>
            `;
        }
    }
    
    // Load messages
    await loadMessages();
    
    // Join conversation socket
    joinConversationSocket(currentConversationId);
}

// Load messages for current conversation
async function loadMessages() {
    if (!currentConversationId) return;
    
    const messagesContainer = document.getElementById('chatMessages');
    
    try {
        const response = await makeRequest(`/conversations/${currentConversationId}/messages`);
        
        if (response.status === 200 && response.data.messages) {
            const messages = response.data.messages;
            
            if (messages.length === 0) {
                messagesContainer.innerHTML = `
                    <div class="empty-messages">
                        <p>No messages yet. Start the conversation!</p>
                    </div>
                `;
            } else {
                messagesContainer.innerHTML = messages.map(msg => {
                    const isSent = msg.sender_username === currentUsername;
                    lastMessageId = Math.max(lastMessageId, msg.id);
                    
                    return `
                        <div class="message ${isSent ? 'sent' : 'received'}" data-message-id="${msg.id}">
                            <div class="message-content">${escapeHtml(msg.message)}</div>
                            <div class="message-time">${formatTime(msg.created_at)}</div>
                        </div>
                    `;
                }).join('');
                
                scrollToBottom();
            }
        }
    } catch (error) {
        console.error('Error loading messages:', error);
        messagesContainer.innerHTML = `
            <div class="empty-messages">
                <p>Error loading messages</p>
            </div>
        `;
    }
}

// Poll for new messages
async function pollForNewMessages() {
    if (!currentConversationId) return;
    
    try {
        const response = await makeRequest(`/conversations/${currentConversationId}/messages`);
        
        if (response.status === 200 && response.data.messages) {
            const messages = response.data.messages;
            const newMessages = messages.filter(msg => msg.id > lastMessageId);
            
            if (newMessages.length > 0) {
                const messagesContainer = document.getElementById('chatMessages');
                
                // Remove empty state if present
                const emptyState = messagesContainer.querySelector('.empty-messages');
                if (emptyState) emptyState.remove();
                
                newMessages.forEach(msg => {
                    const isSent = msg.sender_username === currentUsername;
                    lastMessageId = Math.max(lastMessageId, msg.id);
                    
                    const messageDiv = document.createElement('div');
                    messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
                    messageDiv.setAttribute('data-message-id', msg.id);
                    messageDiv.innerHTML = `
                        <div class="message-content">${escapeHtml(msg.message)}</div>
                        <div class="message-time">${formatTime(msg.created_at)}</div>
                    `;
                    messagesContainer.appendChild(messageDiv);
                });
                
                scrollToBottom();
            }
        }
        
        // Also refresh conversations list
        await loadConversations();
    } catch (error) {
        console.error('Error polling for messages:', error);
    }
}

// Start polling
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

// Send message
async function sendMessage(e) {
    e.preventDefault();
    
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const messageText = messageInput.value.trim();
    
    if (!messageText || !currentConversationId) return;
    
    sendBtn.disabled = true;
    messageInput.disabled = true;
    
    try {
        const response = await makeRequest(`/conversations/${currentConversationId}/messages`, 'POST', {
            message: messageText
        });
        
        if (response.status === 201) {
            messageInput.value = '';
            messageInput.style.height = 'auto';
            
            // Stop typing indicator
            stopTyping();
            
            // Add message to UI immediately
            const messagesContainer = document.getElementById('chatMessages');
            const emptyState = messagesContainer.querySelector('.empty-messages');
            if (emptyState) emptyState.remove();
            
            const msg = response.data;
            lastMessageId = Math.max(lastMessageId, msg.id);
            
            const messageDiv = document.createElement('div');
            messageDiv.className = 'message sent';
            messageDiv.setAttribute('data-message-id', msg.id);
            messageDiv.innerHTML = `
                <div class="message-content">${escapeHtml(msg.message)}</div>
                <div class="message-time">${formatTime(msg.created_at)}</div>
            `;
            messagesContainer.appendChild(messageDiv);
            
            scrollToBottom();
            
            // Refresh conversations list
            await loadConversations();
        } else {
            alert(response.data.error || 'Failed to send message');
        }
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message');
    } finally {
        sendBtn.disabled = !messageInput.value.trim();
        messageInput.disabled = false;
        messageInput.focus();
    }
}

// Open new chat modal
async function openNewChatModal() {
    const modal = document.getElementById('newChatModal');
    const usersList = document.getElementById('usersList');
    
    modal.classList.remove('hidden');
    usersList.innerHTML = '<div class="loading-indicator">Loading colleagues...</div>';
    
    try {
        const response = await makeRequest('/room-users');
        
        if (response.status === 200 && response.data.users) {
            roomUsers = response.data.users.filter(u => u.username !== currentUsername);
            renderUsersList();
        } else {
            usersList.innerHTML = `
                <div class="empty-users">
                    <p>No colleagues found</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading users:', error);
        usersList.innerHTML = `
            <div class="empty-users">
                <p>Error loading colleagues</p>
            </div>
        `;
    }
}

// Render users list
function renderUsersList(filter = '') {
    const usersList = document.getElementById('usersList');
    
    let filteredUsers = roomUsers;
    if (filter) {
        const searchLower = filter.toLowerCase();
        filteredUsers = roomUsers.filter(u => 
            u.username.toLowerCase().includes(searchLower)
        );
    }
    
    if (filteredUsers.length === 0) {
        usersList.innerHTML = `
            <div class="empty-users">
                <p>${filter ? 'No matching colleagues' : 'No colleagues found'}</p>
            </div>
        `;
        return;
    }
    
    usersList.innerHTML = filteredUsers.map(user => {
        const avatarHtml = user.avatar_url 
            ? `<img src="${user.avatar_url.startsWith('http') ? user.avatar_url : 'http://localhost:5000' + user.avatar_url}" alt="${user.username}">`
            : `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
        
        return `
            <div class="user-item" onclick="startConversation('${escapeHtml(user.username)}')">
                <div class="user-avatar">${avatarHtml}</div>
                <div class="user-details">
                    <div class="user-name">${escapeHtml(user.username)}</div>
                    <div class="user-company">${escapeHtml(user.company_name || 'Your company')}</div>
                </div>
            </div>
        `;
    }).join('');
}

// Start conversation with a user
async function startConversation(username) {
    const modal = document.getElementById('newChatModal');
    
    try {
        const response = await makeRequest('/conversations', 'POST', {
            partner_username: username
        });
        
        if (response.status === 201 || response.status === 200) {
            modal.classList.add('hidden');
            
            // Reload conversations and select the new one
            await loadConversations();
            
            const conversationId = response.data.id;
            if (conversationId) {
                await selectConversation(conversationId);
            }
        } else {
            alert(response.data.error || 'Failed to start conversation');
        }
    } catch (error) {
        console.error('Error starting conversation:', error);
        alert('Failed to start conversation');
    }
}

// Close new chat modal
function closeNewChatModal() {
    const modal = document.getElementById('newChatModal');
    modal.classList.add('hidden');
}

// Check for pre-selected user from home page
function checkPreSelectedUser() {
    const preSelectedUser = sessionStorage.getItem('chatWithUser');
    if (preSelectedUser) {
        sessionStorage.removeItem('chatWithUser');
        startConversation(preSelectedUser);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Message form
    const messageForm = document.getElementById('messageForm');
    messageForm.addEventListener('submit', sendMessage);
    
    // Message input
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    
    messageInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        sendBtn.disabled = !this.value.trim();
        
        // Handle typing indicator
        handleTyping();
    });
    
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage(e);
        }
    });
    
    // New chat button
    document.getElementById('newChatBtn').addEventListener('click', openNewChatModal);
    
    // Modal close
    document.getElementById('closeModalBtn').addEventListener('click', closeNewChatModal);
    document.querySelector('.modal-overlay').addEventListener('click', closeNewChatModal);
    
    // User search
    document.getElementById('userSearchInput').addEventListener('input', function() {
        renderUsersList(this.value);
    });
    
    // Mobile back button
    document.getElementById('mobileBackBtn').addEventListener('click', () => {
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.remove('hidden-mobile');
        
        const activeChat = document.getElementById('activeChat');
        const chatEmptyState = document.getElementById('chatEmptyState');
        activeChat.classList.add('hidden');
        chatEmptyState.classList.remove('hidden');
        
        currentConversationId = null;
    });
    
    // Logout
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
}

// Utility functions
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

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

function scrollToBottom() {
    const messagesContainer = document.getElementById('chatMessages');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Visibility change handler
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        stopPolling();
    } else {
        startPolling();
        if (currentConversationId) {
            loadMessages();
        }
        loadConversations();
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
