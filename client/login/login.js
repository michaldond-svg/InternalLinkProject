// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', () => {
    const token = sessionStorage.getItem('authToken');
    if (token) {
        // Verify token is still valid
        verifyToken(token);
    }
    
    // Set up form validation
    setupFormValidation();
});

// Verify token and redirect if valid
async function verifyToken(token) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/verify`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            // Token is valid, redirect to home
            window.location.href = '../home/home.html';
        } else {
            // Token invalid, remove it
            sessionStorage.removeItem('authToken');
        }
    } catch (error) {
        sessionStorage.removeItem('authToken');
    }
}

// Setup form validation
function setupFormValidation() {
    const form = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const usernameError = document.getElementById('username-error');
    const passwordError = document.getElementById('password-error');

    // Real-time validation on blur
    usernameInput.addEventListener('blur', () => {
        validateField(usernameInput, usernameError, 'Username is required');
    });

    passwordInput.addEventListener('blur', () => {
        validateField(passwordInput, passwordError, 'Password is required');
    });

    // Clear errors on input
    usernameInput.addEventListener('input', () => {
        clearFieldError(usernameInput, usernameError);
    });

    passwordInput.addEventListener('input', () => {
        clearFieldError(passwordInput, passwordError);
    });

    // Enter key support (form submit handles this)
    form.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            form.dispatchEvent(new Event('submit'));
        }
    });
}

// Validate a single field
function validateField(input, errorElement, errorMessage) {
    const value = input.value.trim();
    
    if (!value) {
        showFieldError(input, errorElement, errorMessage);
        return false;
    } else {
        clearFieldError(input, errorElement);
        return true;
    }
}

// Show field error
function showFieldError(input, errorElement, message) {
    input.classList.add('error');
    input.setAttribute('aria-invalid', 'true');
    errorElement.textContent = message;
    errorElement.classList.add('show');
}

// Clear field error
function clearFieldError(input, errorElement) {
    input.classList.remove('error');
    input.setAttribute('aria-invalid', 'false');
    errorElement.textContent = '';
    errorElement.classList.remove('show');
}

// Clear all errors
function clearAllErrors() {
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const usernameError = document.getElementById('username-error');
    const passwordError = document.getElementById('password-error');
    const generalError = document.getElementById('errorMessage');

    clearFieldError(usernameInput, usernameError);
    clearFieldError(passwordInput, passwordError);
    generalError.classList.remove('show');
    generalError.textContent = '';
}

// Handle login form submission
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const loginBtn = document.getElementById('loginBtn');
    const errorMessage = document.getElementById('errorMessage');
    const usernameError = document.getElementById('username-error');
    const passwordError = document.getElementById('password-error');
    
    // Clear previous errors
    clearAllErrors();
    
    // Validate fields
    let isValid = true;
    if (!username) {
        showFieldError(usernameInput, usernameError, 'Username is required');
        isValid = false;
    }
    if (!password) {
        showFieldError(passwordInput, passwordError, 'Password is required');
        isValid = false;
    }
    
    if (!isValid) {
        // Focus first invalid field
        if (!username) {
            usernameInput.focus();
        } else if (!password) {
            passwordInput.focus();
        }
        return;
    }
    
    // Disable button and show loading state
    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';
    loginBtn.setAttribute('aria-busy', 'true');
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store token and redirect
            sessionStorage.setItem('authToken', data.token);
            sessionStorage.setItem('username', data.username);
            window.location.href = '../home/home.html';
        } else {
            // Show general error message
            errorMessage.textContent = data.error || 'Login failed. Please check your credentials and try again.';
            errorMessage.classList.add('show');
            
            // Re-enable button
            loginBtn.disabled = false;
            loginBtn.textContent = 'Log in';
            loginBtn.removeAttribute('aria-busy');
            
            // Focus password field for retry
            passwordInput.focus();
        }
    } catch (error) {
        errorMessage.textContent = 'Network error. Please check if the server is running and try again.';
        errorMessage.classList.add('show');
        
        // Re-enable button
        loginBtn.disabled = false;
        loginBtn.textContent = 'Log in';
        loginBtn.removeAttribute('aria-busy');
        
        // Focus username field
        usernameInput.focus();
    }
});

