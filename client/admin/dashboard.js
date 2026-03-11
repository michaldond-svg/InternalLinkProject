// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Admin username constant
const ADMIN_USERNAME = 'admin';

let currentUsername = null;
let charts = {};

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
        document.getElementById('dashboardContent').classList.add('hidden');
        return;
    }
    
    // User is admin - show dashboard content
    document.getElementById('accessDenied').classList.add('hidden');
    document.getElementById('dashboardContent').classList.remove('hidden');
    
    // Load dashboard data
    loadDashboardData();
    
    // Setup refresh button
    document.getElementById('refreshBtn').addEventListener('click', loadDashboardData);
    
    // Setup time range selector
    document.getElementById('timeRangeSelect').addEventListener('change', () => {
        loadMessagesOverTime();
    });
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

// Load all dashboard data
async function loadDashboardData() {
    try {
        // Load stats
        await loadStats();
        
        // Load charts
        await loadMessagesOverTime();
        await loadUsersPerRoom();
        await loadMessagesByType();
        await loadMessagesPerRoom();
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Load statistics
async function loadStats() {
    try {
        const response = await makeRequest('/admin/analytics/stats');
        
        if (response.status === 200 && response.data) {
            const stats = response.data;
            document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
            document.getElementById('totalRooms').textContent = stats.totalRooms || 0;
            document.getElementById('totalMessages').textContent = stats.totalMessages || 0;
            document.getElementById('activeUsers').textContent = stats.activeUsers || 0;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load messages over time chart
async function loadMessagesOverTime() {
    try {
        const timeRange = document.getElementById('timeRangeSelect').value;
        const response = await makeRequest(`/admin/analytics/messages-over-time?days=${timeRange}`);
        
        if (response.status === 200 && response.data) {
            const data = response.data;
            
            if (charts.messagesOverTime) {
                charts.messagesOverTime.destroy();
            }
            
            const ctx = document.getElementById('messagesOverTimeChart').getContext('2d');
            charts.messagesOverTime = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.labels || [],
                    datasets: [{
                        label: 'Messages',
                        data: data.values || [],
                        borderColor: 'rgb(59, 130, 246)',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading messages over time:', error);
    }
}

// Load users per room chart
async function loadUsersPerRoom() {
    try {
        const response = await makeRequest('/admin/analytics/users-per-room');
        
        if (response.status === 200 && response.data) {
            const data = response.data;
            
            if (charts.usersPerRoom) {
                charts.usersPerRoom.destroy();
            }
            
            const ctx = document.getElementById('usersPerRoomChart').getContext('2d');
            charts.usersPerRoom = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.labels || [],
                    datasets: [{
                        label: 'Users',
                        data: data.values || [],
                        backgroundColor: [
                            'rgba(239, 68, 68, 0.8)',
                            'rgba(249, 115, 22, 0.8)',
                            'rgba(234, 179, 8, 0.8)',
                            'rgba(34, 197, 94, 0.8)',
                            'rgba(59, 130, 246, 0.8)',
                            'rgba(147, 51, 234, 0.8)',
                            'rgba(236, 72, 153, 0.8)'
                        ],
                        borderColor: [
                            'rgb(239, 68, 68)',
                            'rgb(249, 115, 22)',
                            'rgb(234, 179, 8)',
                            'rgb(34, 197, 94)',
                            'rgb(59, 130, 246)',
                            'rgb(147, 51, 234)',
                            'rgb(236, 72, 153)'
                        ],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading users per room:', error);
    }
}

// Load messages by type chart
async function loadMessagesByType() {
    try {
        const response = await makeRequest('/admin/analytics/messages-by-type');
        
        if (response.status === 200 && response.data) {
            const data = response.data;
            
            if (charts.messagesByType) {
                charts.messagesByType.destroy();
            }
            
            const ctx = document.getElementById('messagesByTypeChart').getContext('2d');
            charts.messagesByType = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: data.labels || [],
                    datasets: [{
                        data: data.values || [],
                        backgroundColor: [
                            'rgba(59, 130, 246, 0.8)',
                            'rgba(34, 197, 94, 0.8)',
                            'rgba(234, 179, 8, 0.8)',
                            'rgba(239, 68, 68, 0.8)',
                            'rgba(147, 51, 234, 0.8)'
                        ],
                        borderColor: [
                            'rgb(59, 130, 246)',
                            'rgb(34, 197, 94)',
                            'rgb(234, 179, 8)',
                            'rgb(239, 68, 68)',
                            'rgb(147, 51, 234)'
                        ],
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading messages by type:', error);
    }
}

// Load messages per room chart
async function loadMessagesPerRoom() {
    try {
        const response = await makeRequest('/admin/analytics/messages-per-room');
        
        if (response.status === 200 && response.data) {
            const data = response.data;
            
            if (charts.messagesPerRoom) {
                charts.messagesPerRoom.destroy();
            }
            
            const ctx = document.getElementById('messagesPerRoomChart').getContext('2d');
            charts.messagesPerRoom = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.labels || [],
                    datasets: [{
                        label: 'Messages',
                        data: data.values || [],
                        backgroundColor: 'rgba(147, 51, 234, 0.8)',
                        borderColor: 'rgb(147, 51, 234)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading messages per room:', error);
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
