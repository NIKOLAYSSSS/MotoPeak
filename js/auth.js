/* Управление JWT-токеном и авторизацией. */
(function () {
    'use strict';

    const TOKEN_KEY = 'motopeak-token';
    let currentUser = null;
    let authReady = false;

    function getToken() {
        try {
            return localStorage.getItem(TOKEN_KEY);
        } catch (e) { return null; }
    }

    function setToken(token) {
        try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
    }

    function clearToken() {
        try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
        currentUser = null;
    }

    async function apiFetch(path, options) {
        const opts = options || {};
        const headers = new Headers(opts.headers || {});
        const token = getToken();
        if (token) headers.set('Authorization', 'Bearer ' + token);
        const response = await fetch('/api' + path, Object.assign({}, opts, { headers }));
        if (response.status === 401 && token) {
            clearToken();
            window.dispatchEvent(new Event('motopeak-auth-changed'));
        }
        return response;
    }

    async function login(email, password) {
        const body = new URLSearchParams();
        body.set('username', email);
        body.set('password', password);
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString(),
        });
        if (!response.ok) {
            throw new Error(await window.MotoPeakUtils.readErrorMessage(
                response, 'Не удалось войти'));
        }
        const data = await response.json();
        setToken(data.access_token);
        await loadCurrentUser();
        window.dispatchEvent(new Event('motopeak-auth-changed'));
        return currentUser;
    }

    async function register(email, password, fullName) {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, full_name: fullName || null }),
        });
        if (!response.ok) {
            throw new Error(await window.MotoPeakUtils.readErrorMessage(
                response, 'Ошибка регистрации'));
        }
        return response.json();
    }

    async function loadCurrentUser() {
        if (!getToken()) { currentUser = null; return null; }
        const response = await apiFetch('/auth/me');
        if (!response.ok) { currentUser = null; return null; }
        currentUser = await response.json();
        return currentUser;
    }

    function logout() {
        clearToken();
        window.dispatchEvent(new Event('motopeak-auth-changed'));
    }

    function getUser() { return currentUser; }

    // true после первой попытки загрузить пользователя по токену
    function isReady() { return authReady; }

    function goToLogin() {
        const back = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = '/login.html?redirect=' + back;
    }

    window.MotoPeakAuth = {
        apiFetch,
        login,
        register,
        logout,
        getUser,
        isReady,
        getToken,
        loadCurrentUser,
        goToLogin,
    };

    document.addEventListener('DOMContentLoaded', function () {
        loadCurrentUser().finally(function () {
            authReady = true;
            window.dispatchEvent(new Event('motopeak-auth-changed'));
        });
    });
})();