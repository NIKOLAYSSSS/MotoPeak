/* Страница входа/регистрации. */
(function () {
    'use strict';

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const tabs = document.querySelectorAll('.login-tabs button');
    const flash = document.getElementById('login-flash');
    if (!loginForm || !registerForm) return;

    function showFlash(text, isError) {
        flash.textContent = text;
        flash.className = 'flash ' + (isError ? 'error' : 'success');
        flash.hidden = false;
    }

    function switchTab(name) {
        tabs.forEach(function (t) {
            t.classList.toggle('active', t.dataset.tab === name);
        });
        loginForm.hidden = name !== 'login';
        registerForm.hidden = name !== 'register';
    }

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () { switchTab(tab.dataset.tab); });
    });

    // Переход разрешён только на страницы этого же сайта
    // (защита от открытого перенаправления).
    function getSafeRedirect() {
        const target = new URLSearchParams(window.location.search).get('redirect');
        const isLocalPath = target && target.startsWith('/')
            && !target.startsWith('//') && !target.includes('\\');
        return isLocalPath ? target : '/index.html';
    }

    function redirectAfterAuth() {
        window.location.href = getSafeRedirect();
    }

    loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        const email = loginForm.email.value.trim();
        const password = loginForm.password.value;
        try {
            await window.MotoPeakAuth.login(email, password);
            redirectAfterAuth();
        } catch (error) {
            showFlash(error.message, true);
        }
    });

    registerForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        const email = registerForm.email.value.trim();
        const password = registerForm.password.value;
        const fullName = registerForm.full_name.value.trim();
        try {
            await window.MotoPeakAuth.register(email, password, fullName);
            await window.MotoPeakAuth.login(email, password);
            redirectAfterAuth();
        } catch (error) {
            showFlash(error.message, true);
        }
    });

    if (window.MotoPeakAuth.getUser()) {
        window.location.href = '/index.html';
    }
})();