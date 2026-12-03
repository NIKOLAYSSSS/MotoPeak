/* Общие вспомогательные функции страниц. */
(function () {
    'use strict';

    const priceFormat = new Intl.NumberFormat('ru-RU', {
        style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
    });
    const HTML_ESCAPES = {
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    };

    function formatPrice(value) {
        return priceFormat.format(value);
    }

    // Экранирует текст перед вставкой в разметку через innerHTML.
    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, function (char) {
            return HTML_ESCAPES[char];
        });
    }

    // Достаёт понятное сообщение об ошибке из ответа сервера.
    async function readErrorMessage(response, fallback) {
        const data = await response.json().catch(function () { return {}; });
        if (typeof data.detail === 'string') return data.detail;
        if (response.status === 422) {
            return 'Проверьте введённые данные (пароль — от 6 до 72 символов).';
        }
        return fallback;
    }

    window.MotoPeakUtils = { formatPrice, escapeHtml, readErrorMessage };
})();
