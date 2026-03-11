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

let invitationCodeValidationTimeout = null;
let validatedInvitationCode = null;

// Setup form validation
function setupFormValidation() {
    const form = document.getElementById('signupForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const invitationCodeInput = document.getElementById('invitationCode');
    const usernameError = document.getElementById('username-error');
    const passwordError = document.getElementById('password-error');
    const confirmPasswordError = document.getElementById('confirmPassword-error');
    const invitationCodeError = document.getElementById('invitationCode-error');
    const invitationCodeSuccess = document.getElementById('invitationCode-success');

    // Real-time validation on blur
    usernameInput.addEventListener('blur', () => {
        validateUsername(usernameInput, usernameError);
    });

    passwordInput.addEventListener('blur', () => {
        validatePassword(passwordInput, passwordError);
        // Also check password match if confirm password has a value
        if (confirmPasswordInput.value) {
            validatePasswordMatch(passwordInput, confirmPasswordInput, confirmPasswordError);
        }
    });

    confirmPasswordInput.addEventListener('blur', () => {
        validatePasswordMatch(passwordInput, confirmPasswordInput, confirmPasswordError);
    });

    // Clear errors on input
    usernameInput.addEventListener('input', () => {
        clearFieldError(usernameInput, usernameError);
    });

    passwordInput.addEventListener('input', () => {
        clearFieldError(passwordInput, passwordError);
        // Clear confirm password error if passwords match
        if (confirmPasswordInput.value && passwordInput.value === confirmPasswordInput.value) {
            clearFieldError(confirmPasswordInput, confirmPasswordError);
        }
    });

    confirmPasswordInput.addEventListener('input', () => {
        clearFieldError(confirmPasswordInput, confirmPasswordError);
    });

    // Invitation code validation with debounce
    invitationCodeInput.addEventListener('input', () => {
        clearFieldError(invitationCodeInput, invitationCodeError);
        clearFieldSuccess(invitationCodeInput, invitationCodeSuccess);
        validatedInvitationCode = null;
        
        // Debounce validation
        if (invitationCodeValidationTimeout) {
            clearTimeout(invitationCodeValidationTimeout);
        }
        
        const code = invitationCodeInput.value.trim();
        if (code.length > 0) {
            invitationCodeValidationTimeout = setTimeout(() => {
                validateInvitationCode(invitationCodeInput, invitationCodeError, invitationCodeSuccess);
            }, 500);
        }
    });

    invitationCodeInput.addEventListener('blur', () => {
        const code = invitationCodeInput.value.trim();
        if (code.length > 0 && !validatedInvitationCode) {
            validateInvitationCode(invitationCodeInput, invitationCodeError, invitationCodeSuccess);
        }
    });

    // Enter key support (form submit handles this)
    form.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            form.dispatchEvent(new Event('submit'));
        }
    });
}

// Validate username
function validateUsername(input, errorElement) {
    const value = input.value.trim();
    
    if (!value) {
        showFieldError(input, errorElement, 'Username is required');
        return false;
    }
    
    if (value.length < 3) {
        showFieldError(input, errorElement, 'Username must be at least 3 characters');
        return false;
    }
    
    if (value.length > 50) {
        showFieldError(input, errorElement, 'Username must be less than 50 characters');
        return false;
    }
    
    // Check for valid characters (alphanumeric and underscore)
    if (!/^[a-zA-Z0-9_]+$/.test(value)) {
        showFieldError(input, errorElement, 'Username can only contain letters, numbers, and underscores');
        return false;
    }
    
    clearFieldError(input, errorElement);
    return true;
}

// Validate password
function validatePassword(input, errorElement) {
    const value = input.value;
    
    if (!value) {
        showFieldError(input, errorElement, 'Password is required');
        return false;
    }
    
    if (value.length < 6) {
        showFieldError(input, errorElement, 'Password must be at least 6 characters');
        return false;
    }
    
    clearFieldError(input, errorElement);
    return true;
}

// Validate password match
function validatePasswordMatch(passwordInput, confirmPasswordInput, errorElement) {
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    
    if (!confirmPassword) {
        showFieldError(confirmPasswordInput, errorElement, 'Please confirm your password');
        return false;
    }
    
    if (password !== confirmPassword) {
        showFieldError(confirmPasswordInput, errorElement, 'Passwords do not match');
        return false;
    }
    
    clearFieldError(confirmPasswordInput, errorElement);
    return true;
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

// Show field success
function showFieldSuccess(input, successElement, message) {
    input.classList.remove('error');
    input.classList.add('success');
    input.setAttribute('aria-invalid', 'false');
    successElement.textContent = message;
    successElement.classList.add('show');
}

// Clear field success
function clearFieldSuccess(input, successElement) {
    input.classList.remove('success');
    successElement.textContent = '';
    successElement.classList.remove('show');
}

// Validate invitation code
async function validateInvitationCode(input, errorElement, successElement) {
    const code = input.value.trim().toUpperCase();
    
    if (!code) {
        showFieldError(input, errorElement, 'Invitation code is required');
        return false;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/invitation-codes/validate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code })
        });
        
        const data = await response.json();
        
        if (data.valid) {
            validatedInvitationCode = code;
            showFieldSuccess(input, successElement, `Valid! You'll join ${data.companyName}`);
            return true;
        } else {
            validatedInvitationCode = null;
            showFieldError(input, errorElement, data.error || 'Invalid invitation code');
            return false;
        }
    } catch (error) {
        // Don't show error for network issues, will be validated on submit
        return true;
    }
}

// Clear all errors
function clearAllErrors() {
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const invitationCodeInput = document.getElementById('invitationCode');
    const usernameError = document.getElementById('username-error');
    const passwordError = document.getElementById('password-error');
    const confirmPasswordError = document.getElementById('confirmPassword-error');
    const invitationCodeError = document.getElementById('invitationCode-error');
    const invitationCodeSuccess = document.getElementById('invitationCode-success');
    const generalError = document.getElementById('errorMessage');

    clearFieldError(usernameInput, usernameError);
    clearFieldError(passwordInput, passwordError);
    clearFieldError(confirmPasswordInput, confirmPasswordError);
    clearFieldError(invitationCodeInput, invitationCodeError);
    clearFieldSuccess(invitationCodeInput, invitationCodeSuccess);
    generalError.classList.remove('show');
    generalError.textContent = '';
}

// Handle signup form submission
document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    const signupBtn = document.getElementById('signupBtn');
    const errorMessage = document.getElementById('errorMessage');
    const usernameError = document.getElementById('username-error');
    const passwordError = document.getElementById('password-error');
    const confirmPasswordError = document.getElementById('confirmPassword-error');
    
    // Clear previous errors
    clearAllErrors();
    
    // Get invitation code elements
    const invitationCodeInput = document.getElementById('invitationCode');
    const invitationCodeError = document.getElementById('invitationCode-error');
    const invitationCodeSuccess = document.getElementById('invitationCode-success');
    const invitationCode = invitationCodeInput.value.trim().toUpperCase();
    
    // Validate fields
    let isValid = true;
    if (!validateUsername(usernameInput, usernameError)) {
        isValid = false;
    }
    if (!validatePassword(passwordInput, passwordError)) {
        isValid = false;
    }
    if (!validatePasswordMatch(passwordInput, confirmPasswordInput, confirmPasswordError)) {
        isValid = false;
    }
    
    // Validate invitation code (required)
    if (!invitationCode) {
        showFieldError(invitationCodeInput, invitationCodeError, 'Invitation code is required');
        isValid = false;
    } else if (!validatedInvitationCode) {
        // If code entered but not yet validated, validate it now
        const codeValid = await validateInvitationCode(invitationCodeInput, invitationCodeError, invitationCodeSuccess);
        if (!codeValid) {
            isValid = false;
        }
    }
    
    if (!isValid) {
        // Focus first invalid field
        if (!username || username.length < 3 || username.length > 50 || !/^[a-zA-Z0-9_]+$/.test(username)) {
            usernameInput.focus();
        } else if (!password || password.length < 6) {
            passwordInput.focus();
        } else if (password !== confirmPassword) {
            confirmPasswordInput.focus();
        } else {
            invitationCodeInput.focus();
        }
        return;
    }
    
    // Disable button and show loading state
    signupBtn.disabled = true;
    signupBtn.textContent = 'Creating account...';
    signupBtn.setAttribute('aria-busy', 'true');
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                username, 
                password,
                invitationCode
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store token and redirect
            sessionStorage.setItem('authToken', data.token);
            sessionStorage.setItem('username', data.username);
            window.location.href = '../home/home.html';
        } else {
            // Show general error message
            errorMessage.textContent = data.error || 'Signup failed. Please try again.';
            errorMessage.classList.add('show');
            
            // If username already exists, highlight username field
            if (data.error && data.error.toLowerCase().includes('username') && data.error.toLowerCase().includes('exists')) {
                showFieldError(usernameInput, usernameError, 'Username already exists');
            }
            
            // Re-enable button
            signupBtn.disabled = false;
            signupBtn.textContent = 'Sign Up';
            signupBtn.removeAttribute('aria-busy');
            
            // Focus username field for retry
            usernameInput.focus();
        }
    } catch (error) {
        errorMessage.textContent = 'Network error. Please check if the server is running and try again.';
        errorMessage.classList.add('show');
        
        // Re-enable button
        signupBtn.disabled = false;
        signupBtn.textContent = 'Sign Up';
        signupBtn.removeAttribute('aria-busy');
        
        // Focus username field
        usernameInput.focus();
    }
});

