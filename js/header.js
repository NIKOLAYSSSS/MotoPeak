/* Отрисовка блока пользователя в шапке. */
(function () {
    'use strict';

    const block = document.getElementById('auth-block');
    if (!block) return;

    function render() {
        const user = window.MotoPeakAuth.getUser();
        block.innerHTML = '';
        if (user) {
            const name = document.createElement('span');
            name.className = 'user-name';
            name.textContent = user.full_name || user.email;
            const logoutLink = document.createElement('a');
            logoutLink.href = '#';
            logoutLink.className = 'logout-link';
            logoutLink.textContent = 'Выйти';
            logoutLink.addEventListener('click', function (e) {
                e.preventDefault();
                window.MotoPeakAuth.logout();
            });
            block.appendChild(name);
            block.appendChild(logoutLink);
        } else {
            const link = document.createElement('a');
            link.href = '/login.html';
            link.className = 'btn btn-small';
            link.textContent = 'Войти';
            block.appendChild(link);
        }
    }

    window.addEventListener('motopeak-auth-changed', render);
    render();
})();