const API_BASE = '/api';
let authToken = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || '{}');

function setAuth(token, user) {
    authToken = token;
    currentUser = user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
    authToken = null;
    currentUser = {};
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

function isAuthenticated() {
    return !!authToken;
}

async function apiCall(url, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const response = await fetch(API_BASE + url, options);
    if (response.status === 401) {
        clearAuth();
        window.location.href = '/login';
        return null;
    }
    return response.json();
}

document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('loginForm')) {
        document.getElementById('loginForm').addEventListener('submit', handleLogin);
    }
    if (document.getElementById('registerForm')) {
        document.getElementById('registerForm').addEventListener('submit', handleRegister);
    }

    if (isAuthenticated()) {
        updateUserUI();
    }
});

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(API_BASE + '/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.success) {
            setAuth(data.data.token, data.data);
            const role = data.data.role;
            if (role === 'CUSTOMER') {
                window.location.href = '/dashboard';
            } else {
                window.location.href = '/admin/overview';
            }
        } else {
            alert(data.message || 'Login failed');
        }
    } catch (err) {
        alert('Login error: ' + err.message);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
        alert('Passwords do not match');
        return;
    }

    try {
        const res = await fetch(API_BASE + '/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, phone, password })
        });
        const data = await res.json();

        if (data.success) {
            setAuth(data.data.token, data.data);
            const role = data.data.role;
            if (role === 'CUSTOMER') {
                window.location.href = '/dashboard';
            } else {
                window.location.href = '/admin/overview';
            }
        } else {
            alert(data.message || 'Registration failed');
        }
    } catch (err) {
        alert('Registration error: ' + err.message);
    }
}

function updateUserUI() {
    const nameElements = document.querySelectorAll('#userName, #userDisplayName, #adminName');
    nameElements.forEach(el => {
        if (el) el.textContent = currentUser.name || 'User';
    });

    const pointsEl = document.getElementById('userPoints');
    if (pointsEl && currentUser.loyaltyPoints !== undefined) {
        pointsEl.textContent = currentUser.loyaltyPoints;
    }

    const role = (currentUser.role || '').toUpperCase();
    if (role === 'CUSTOMER') {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    } else {
        document.querySelectorAll('.customer-only').forEach(el => el.style.display = 'none');
    }
}

function logout() {
    clearAuth();
    window.location.href = '/login';
}
