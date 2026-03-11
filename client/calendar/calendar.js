// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Admin username constant
const ADMIN_USERNAME = 'admin';

let currentUsername = null;
let currentRoomId = null;
let adminCurrentRoomId = null;
let allRooms = [];
let currentDate = new Date();
let currentMonth = currentDate.getMonth();
let currentYear = currentDate.getFullYear();
let events = [];
let editingEventId = null;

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

    // Load user's room info (and for admin, load all rooms)
    await loadUserRoom();

    // Initialize calendar
    renderCalendar();

    // Setup event listeners
    setupEventListeners();
    
    // Setup color picker sync (once)
    const colorInput = document.getElementById('eventColor');
    const colorTextInput = document.getElementById('eventColorText');
    
    colorInput.addEventListener('input', () => {
        colorTextInput.value = colorInput.value;
    });

    colorTextInput.addEventListener('input', () => {
        const colorValue = colorTextInput.value;
        if (/^#[0-9A-Fa-f]{6}$/.test(colorValue)) {
            colorInput.value = colorValue;
        }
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

// Load user's room info
async function loadUserRoom() {
    const roomNameEl = document.getElementById('roomName');
    const roomBadge = document.getElementById('roomBadge');

    // For admin, load all rooms and allow switching
    if (currentUsername === ADMIN_USERNAME) {
        await loadAdminRooms();
        return;
    }

    try {
        const response = await makeRequest('/user/room');

        if (response.status === 200 && response.data.room) {
            const roomName = response.data.room.companyName;
            currentRoomId = response.data.room.id;
            roomNameEl.textContent = roomName;
            roomBadge.classList.remove('no-room');
            
            // Load events for this room
            await loadEvents();
        } else {
            roomNameEl.textContent = 'No Room';
            roomBadge.classList.add('no-room');
        }
    } catch (error) {
        console.error('Error loading room info:', error);
        roomNameEl.textContent = 'No Room';
        roomBadge.classList.add('no-room');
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
                currentRoomId = selectedRoom.id;
                sessionStorage.setItem('adminCurrentRoomId', adminCurrentRoomId);
                roomNameEl.textContent = selectedRoom.companyName;
                roomBadge.classList.remove('no-room');
                // Update badge color based on room
                updateRoomBadgeColor(selectedRoom.companyName);
            } else {
                roomNameEl.textContent = 'No Rooms';
                roomBadge.classList.add('no-room');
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

            // Setup admin room switcher
            setupAdminRoomSwitcher();

            // Load events for the selected room
            await loadEvents();
        }
    } catch (error) {
        console.error('Error loading rooms:', error);
        roomNameEl.textContent = 'Error';
        roomBadge.classList.add('no-room');
    }
}

// Switch admin to a different room
async function switchAdminRoom(room) {
    const roomBadge = document.getElementById('roomBadge');
    const roomNameEl = document.getElementById('roomName');
    const roomDropdown = document.getElementById('roomDropdown');
    const roomDropdownList = document.getElementById('roomDropdownList');

    // Update current room
    adminCurrentRoomId = room.id;
    currentRoomId = room.id;
    sessionStorage.setItem('adminCurrentRoomId', adminCurrentRoomId);

    // Update UI
    roomNameEl.textContent = room.companyName;
    roomBadge.classList.remove('no-room');

    // Update badge color based on room
    updateRoomBadgeColor(room.companyName);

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

    // Reload events for the new room
    await loadEvents();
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

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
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

// Load events for current room
async function loadEvents() {
    // For admin, use the selected room
    const roomIdToLoad = (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) ? adminCurrentRoomId : currentRoomId;
    
    if (!roomIdToLoad) {
        events = [];
        renderCalendar();
        return;
    }

    try {
        const response = await makeRequest(`/rooms/${roomIdToLoad}/calendar/events`);

        if (response.status === 200 && response.data.events) {
            events = response.data.events.map(event => ({
                ...event,
                start_time: new Date(event.start_time),
                end_time: new Date(event.end_time),
                color: event.color || '#3b82f6' // Default color if not provided
            }));
            renderCalendar();
        } else {
            events = [];
            renderCalendar();
        }
    } catch (error) {
        console.error('Error loading events:', error);
        events = [];
        renderCalendar();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navigation buttons
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        renderCalendar();
    });

    document.getElementById('nextMonth').addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        renderCalendar();
    });

    document.getElementById('todayBtn').addEventListener('click', () => {
        const today = new Date();
        currentMonth = today.getMonth();
        currentYear = today.getFullYear();
        renderCalendar();
    });

    // Add event button
    document.getElementById('addEventBtn').addEventListener('click', () => {
        openEventModal();
    });

    // Modal controls
    document.getElementById('closeModal').addEventListener('click', closeEventModal);
    document.getElementById('cancelBtn').addEventListener('click', closeEventModal);
    document.getElementById('eventForm').addEventListener('submit', handleEventSubmit);
    document.getElementById('deleteEventBtn').addEventListener('click', handleDeleteEvent);

    // Close modal on outside click
    document.getElementById('eventModal').addEventListener('click', (e) => {
        if (e.target.id === 'eventModal') {
            closeEventModal();
        }
    });

    // Logout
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
}

// Render calendar
function renderCalendar() {
    const calendarGrid = document.getElementById('calendarGrid');
    const monthYearEl = document.getElementById('currentMonthYear');

    // Update month/year display
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    monthYearEl.textContent = `${monthNames[currentMonth]} ${currentYear}`;

    // Clear calendar
    calendarGrid.innerHTML = '';

    // Create day headers
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayHeaders.forEach(day => {
        const header = document.createElement('div');
        header.className = 'calendar-day-header';
        header.textContent = day;
        calendarGrid.appendChild(header);
    });

    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-day empty';
        calendarGrid.appendChild(emptyCell);
    }

    // Add cells for each day of the month
    const today = new Date();
    const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;

    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        const cellDate = new Date(currentYear, currentMonth, day);
        const isToday = isCurrentMonth && day === today.getDate();

        dayCell.className = 'calendar-day';
        if (isToday) {
            dayCell.classList.add('today');
        }

        // Day number
        const dayNumber = document.createElement('div');
        dayNumber.className = 'day-number';
        dayNumber.textContent = day;
        dayCell.appendChild(dayNumber);

        // Events for this day
        const dayEvents = getEventsForDay(cellDate);
        if (dayEvents.length > 0) {
            const eventsContainer = document.createElement('div');
            eventsContainer.className = 'day-events';
            
            // Show up to 3 events, with indicator for more
            const eventsToShow = dayEvents.slice(0, 3);
            eventsToShow.forEach(event => {
                const eventEl = document.createElement('div');
                // Replace spaces with hyphens for CSS class names
                const eventTypeClass = event.event_type.replace(/\s+/g, '-');
                eventEl.className = `event-item event-${eventTypeClass}`;
                // Apply custom color
                const eventColor = event.color || '#3b82f6';
                eventEl.style.backgroundColor = eventColor + '20'; // Add transparency
                eventEl.style.borderLeftColor = eventColor;
                eventEl.style.color = eventColor;
                eventEl.textContent = event.title;
                eventEl.title = `${event.title} - ${formatEventTime(event)}`;
                eventEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openEventModal(event.id);
                });
                eventsContainer.appendChild(eventEl);
            });

            if (dayEvents.length > 3) {
                const moreEl = document.createElement('div');
                moreEl.className = 'event-more';
                moreEl.textContent = `+${dayEvents.length - 3} more`;
                eventsContainer.appendChild(moreEl);
            }

            dayCell.appendChild(eventsContainer);
        }

        // Make day clickable to add event
        dayCell.addEventListener('click', () => {
            // For admin, use the selected room; for regular users, use their room
            const roomIdToUse = (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) ? adminCurrentRoomId : currentRoomId;
            if (!roomIdToUse) {
                alert('You must be in a room to add events.');
                return;
            }
            openEventModal(null, cellDate);
        });

        calendarGrid.appendChild(dayCell);
    }
}

// Get events for a specific day
function getEventsForDay(date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return events.filter(event => {
        return (event.start_time >= startOfDay && event.start_time <= endOfDay) ||
               (event.end_time >= startOfDay && event.end_time <= endOfDay) ||
               (event.start_time <= startOfDay && event.end_time >= endOfDay);
    });
}

// Format event time for display
function formatEventTime(event) {
    const start = event.start_time;
    const end = event.end_time;
    
    const formatTime = (date) => {
        return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    };

    return `${formatTime(start)} - ${formatTime(end)}`;
}

// Open event modal
function openEventModal(eventId = null, selectedDate = null) {
    const modal = document.getElementById('eventModal');
    const form = document.getElementById('eventForm');
    const modalTitle = document.getElementById('modalTitle');
    const deleteBtn = document.getElementById('deleteEventBtn');
    const titleInput = document.getElementById('eventTitle');
    const typeInput = document.getElementById('eventType');
    const colorInput = document.getElementById('eventColor');
    const colorTextInput = document.getElementById('eventColorText');
    const descriptionInput = document.getElementById('eventDescription');
    const startInput = document.getElementById('eventStartTime');
    const endInput = document.getElementById('eventEndTime');

    editingEventId = eventId;

    if (eventId) {
        // Edit existing event
        const event = events.find(e => e.id === eventId);
        if (!event) {
            alert('Event not found');
            return;
        }

        modalTitle.textContent = 'Edit Event';
        deleteBtn.classList.remove('hidden');
        titleInput.value = event.title;
        typeInput.value = event.event_type || 'meeting';
        const eventColor = event.color || '#3b82f6';
        colorInput.value = eventColor;
        colorTextInput.value = eventColor;
        descriptionInput.value = event.description || '';

        // Format datetime for input (YYYY-MM-DDTHH:mm)
        const formatDateTimeLocal = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day}T${hours}:${minutes}`;
        };

        startInput.value = formatDateTimeLocal(event.start_time);
        endInput.value = formatDateTimeLocal(event.end_time);
    } else {
        // Create new event
        modalTitle.textContent = 'Add Event';
        deleteBtn.classList.add('hidden');
        form.reset();
        // Set default color
        colorInput.value = '#3b82f6';
        colorTextInput.value = '#3b82f6';

        if (selectedDate) {
            // Set default times for selected date
            const start = new Date(selectedDate);
            start.setHours(9, 0, 0, 0);
            const end = new Date(selectedDate);
            end.setHours(10, 0, 0, 0);

            const formatDateTimeLocal = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                const hours = String(date.getHours()).padStart(2, '0');
                const minutes = String(date.getMinutes()).padStart(2, '0');
                return `${year}-${month}-${day}T${hours}:${minutes}`;
            };

            startInput.value = formatDateTimeLocal(start);
            endInput.value = formatDateTimeLocal(end);
        }
    }

    modal.classList.remove('hidden');
}

// Close event modal
function closeEventModal() {
    const modal = document.getElementById('eventModal');
    const form = document.getElementById('eventForm');
    modal.classList.add('hidden');
    form.reset();
    editingEventId = null;
}

// Handle event form submission
async function handleEventSubmit(e) {
    e.preventDefault();

    // For admin, use the selected room; for regular users, use their room
    const roomIdToUse = (currentUsername === ADMIN_USERNAME && adminCurrentRoomId) ? adminCurrentRoomId : currentRoomId;

    if (!roomIdToUse) {
        alert('You must be in a room to add events.');
        return;
    }

    const title = document.getElementById('eventTitle').value.trim();
    const eventType = document.getElementById('eventType').value;
    const color = document.getElementById('eventColor').value;
    const description = document.getElementById('eventDescription').value.trim();
    const startTime = document.getElementById('eventStartTime').value;
    const endTime = document.getElementById('eventEndTime').value;

    if (!title) {
        alert('Title is required');
        return;
    }

    // Validate color
    if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
        alert('Invalid color format. Please use a valid hex color (e.g., #3b82f6)');
        return;
    }

    // Convert datetime-local to ISO format
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    if (endDate <= startDate) {
        alert('End time must be after start time');
        return;
    }

    try {
        let response;
        if (editingEventId) {
            // Update existing event
            response = await makeRequest(`/calendar/events/${editingEventId}`, 'PUT', {
                title,
                event_type: eventType,
                color,
                description,
                start_time: startDate.toISOString(),
                end_time: endDate.toISOString()
            });
        } else {
            // Create new event
            response = await makeRequest(`/rooms/${roomIdToUse}/calendar/events`, 'POST', {
                title,
                event_type: eventType,
                color,
                description,
                start_time: startDate.toISOString(),
                end_time: endDate.toISOString()
            });
        }

        if (response.status === 201 || response.status === 200) {
            closeEventModal();
            await loadEvents();
        } else {
            alert(response.data.error || 'Failed to save event');
        }
    } catch (error) {
        console.error('Error saving event:', error);
        alert('Failed to save event. Please try again.');
    }
}

// Handle delete event
async function handleDeleteEvent() {
    if (!editingEventId) {
        return;
    }

    if (!confirm('Are you sure you want to delete this event?')) {
        return;
    }

    try {
        const response = await makeRequest(`/calendar/events/${editingEventId}`, 'DELETE');

        if (response.status === 200) {
            closeEventModal();
            await loadEvents();
        } else {
            alert(response.data.error || 'Failed to delete event');
        }
    } catch (error) {
        console.error('Error deleting event:', error);
        alert('Failed to delete event. Please try again.');
    }
}
