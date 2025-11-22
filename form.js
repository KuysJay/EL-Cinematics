document.addEventListener('DOMContentLoaded', () => {
    const rememberedUser = localStorage.getItem('rememberedUser');
    const usernameInput = document.getElementById('username');
    const rememberMeCheckbox = document.getElementById('rememberMe');

    if (rememberedUser && usernameInput) {
        usernameInput.value = rememberedUser;
    }
    if (rememberedUser && rememberMeCheckbox) {
        rememberMeCheckbox.checked = true;
    }

    // --- NEW: Password Toggle Logic ---
    const eyeIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"/><path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/></svg>`;
    const eyeSlashIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="m10.79 12.912-1.614-1.615a3.5 3.5 0 0 1-4.474-4.474l-2.06-2.06C.938 6.278 0 8 0 8s3 5.5 8 5.5a7.029 7.029 0 0 0 2.79-.588zM5.21 3.088A7.028 7.028 0 0 1 8 2.5c5 0 8 5.5 8 5.5s-.939 1.721-2.641 3.238l-2.062-2.062a3.5 3.5 0 0 0-4.474-4.474L5.21 3.089z"/><path d="M5.525 7.646a2.5 2.5 0 0 0 2.829 2.829l-2.83-2.829zm4.95.708-2.829-2.83a2.5 2.5 0 0 1 2.829 2.829zm3.171 6-12-12 .708-.708 12 12-.708.708z"/></svg>`;

    function setupPasswordToggle() {
        const toggleIcons = document.querySelectorAll('.toggle-password');

        toggleIcons.forEach(icon => {
            // Set initial icon
            icon.innerHTML = eyeSlashIcon;

            icon.addEventListener('click', () => {
                const targetInputId = icon.getAttribute('data-target');
                const passwordInput = document.getElementById(targetInputId);

                if (passwordInput.type === 'password') {
                    passwordInput.type = 'text';
                    icon.innerHTML = eyeIcon;
                } else {
                    passwordInput.type = 'password';
                    icon.innerHTML = eyeSlashIcon;
                }
            });
        });
    }

    // Call the function to set up toggles
    setupPasswordToggle();
    // --- END NEW ---
});

// Switch between forms
function showLoginForm() {
    document.getElementById('formTitle').textContent = "Login";
    document.getElementById('loginForm').style.display = "block";
    document.getElementById('registerForm').style.display = "none";
    document.getElementById('forgotPasswordContainer').style.display = "none";
}

function showRegisterForm() {
    document.getElementById('formTitle').textContent = "Register";
    document.getElementById('loginForm').style.display = "none";
    document.getElementById('registerForm').style.display = "block";
    document.getElementById('forgotPasswordContainer').style.display = "none";
}

function showForgotPassword() {
    document.getElementById('formTitle').textContent = "Forgot Password";
    document.getElementById('loginForm').style.display = "none";
    document.getElementById('registerForm').style.display = "none";
    document.getElementById('forgotPasswordContainer').style.display = "block";
}

// --- NEW: Reusable function to show messages on the form ---
function showMessage(message, type) {
    const messageEl = document.getElementById('formMessage');
    messageEl.textContent = message;
    messageEl.className = `form-message ${type}`;
    messageEl.style.display = 'block';
}


// Handle login
function handleLogin(event) {
    event.preventDefault();  // Prevent the form from submitting

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;

    // Retrieve stored users from localStorage
    const users = JSON.parse(localStorage.getItem('users')) || [];

    const user = users.find(user => user.username === username && user.password === password);
    const isAdmin = username === 'admin' && password === 'admin123';

    // Check if the user is banned BEFORE proceeding with login
    if (user && user.status === 'banned') {
        showMessage('Your account has been deactivated. Please contact support.', 'error');
        return; // Stop the login process
    }

    if (isAdmin || user) {
        // Handle "Remember Me" logic on successful login
        if (rememberMe) {
            localStorage.setItem('rememberedUser', username);
        } else {
            localStorage.removeItem('rememberedUser');
        }
    }

    // Check if the user is an admin (modify the username/password as needed)
    if (isAdmin) {
        showMessage('Welcome Admin! Redirecting to dashboard...', 'success');
        // Set admin flag in localStorage
        localStorage.setItem('isAdmin', 'true');
        localStorage.setItem('loggedInUser', 'admin');
        // Redirect after a short delay
        setTimeout(() => { window.location.href = "admin.html"; }, 1500);
    }
    else if (user) {
        showMessage(`Welcome, ${username}! Redirecting...`, 'success');
        // Ensure admin flag is not set for regular users
        localStorage.removeItem('isAdmin');
        localStorage.setItem('loggedInUser', username);
        // Redirect after a short delay
        setTimeout(() => { window.location.href = "index.html"; }, 1500);
    } else {
        showMessage("Invalid username or password!", 'error');
    }
}

// Handle registration
function handleRegister(event) {
    event.preventDefault();  // Prevent form submission

    const regUsername = document.getElementById('regUsername').value;
    const regPassword = document.getElementById('regPassword').value;
    const regConfirmPassword = document.getElementById('regConfirmPassword').value;

    // Validate that passwords match
    if (regPassword !== regConfirmPassword) {
        showMessage("Passwords do not match!", 'error');
        return;
    }

    // Retrieve stored users from localStorage
    const users = JSON.parse(localStorage.getItem('users')) || [];

    // Check if the username is already taken
    const existingUser = users.find(user => user.username === regUsername);
    if (existingUser) {
        showMessage("Username is already taken. Please choose another one.", 'error');
        return;
    }

    // Add the new user to the array
    const newUser = {
        username: regUsername,
        password: regPassword, // Initialize with no picture
        profilePicture: "poster/default-avatar.png",
        registeredOn: new Date().toISOString() // Add registration timestamp
    };

    users.push(newUser);

    // Save the updated user list to localStorage
    localStorage.setItem('users', JSON.stringify(users));

    showMessage("Account created successfully. Please log in.", 'success');
    showLoginForm();
}

// --- NEW: Forgot Password Step 1: Find User ---
function handleFindUser(event) {
    event.preventDefault();
    const usernameToFind = document.getElementById('forgotUsername').value;
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userExists = users.some(user => user.username === usernameToFind);

    if (userExists) {
        // User found, show the password reset form
        document.getElementById('findUserForm').style.display = 'none';
        document.getElementById('resetPasswordForm').style.display = 'block';
        document.getElementById('userToReset').value = usernameToFind;
        document.getElementById('usernameForReset').textContent = usernameToFind;
    } else {
        showMessage('Username not found. Please try again.', 'error');
    }
}

// --- NEW: Forgot Password Step 2: Reset Password ---
function handleResetPassword(event) {
    event.preventDefault();
    const username = document.getElementById('userToReset').value;
    const newPassword = document.getElementById('newPasswordForgot').value;
    const confirmNewPassword = document.getElementById('confirmNewPasswordForgot').value;

    if (newPassword.length < 6) {
        showMessage('Password must be at least 6 characters long.', 'error');
        return;
    }

    if (newPassword !== confirmNewPassword) {
        showMessage('Passwords do not match!', 'error');
        return;
    }

    let users = JSON.parse(localStorage.getItem('users')) || [];
    const userIndex = users.findIndex(user => user.username === username);

    if (userIndex > -1) {
        // Update the password for the correct user
        users[userIndex].password = newPassword;
        localStorage.setItem('users', JSON.stringify(users));
        showMessage('Password reset successfully. Please log in.', 'success');
    } else {
        // This case should ideally not happen if the flow is correct
        showMessage('An unexpected error occurred. User not found.', 'error');
    }

    // Reset the forms and show the login form
    document.getElementById('resetPasswordForm').style.display = 'none';
    document.getElementById('findUserForm').style.display = 'block';
    showLoginForm();
}