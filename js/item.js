/* Страница товара: загрузка по id из URL, добавление в корзину. */
(function () {
    'use strict';

    const container = document.getElementById('item-container');
    if (!container) return;

    const utils = window.MotoPeakUtils;
    const productId = Number(new URLSearchParams(window.location.search).get('id'));
    const flash = document.getElementById('item-flash');
    const titleEl = document.getElementById('item-title');
    const crumbEl = document.getElementById('crumb-name');

    function showFlash(text, isError) {
        if (!flash) return;
        flash.textContent = text;
        flash.className = 'flash ' + (isError ? 'error' : 'success');
        flash.hidden = false;
    }

    function showAddedMessage() {
        showFlash('Товар добавлен в корзину. ', false);
        const link = document.createElement('a');
        link.href = '/cart.html';
        link.textContent = 'Перейти в корзину →';
        flash.appendChild(link);
    }

    function showNotFound(message) {
        document.title = 'Товар не найден — MotoPeak';
        if (titleEl) titleEl.textContent = 'Товар не найден';
        if (crumbEl) crumbEl.textContent = 'Не найден';
        container.innerHTML =
            '<p class="flash error">' + utils.escapeHtml(message) + ' ' +
                '<a href="/catalog.html">Перейти в каталог</a></p>';
    }

    async function addToCart(id, button) {
        if (!window.MotoPeakAuth.getUser()) {
            window.MotoPeakAuth.goToLogin();
            return;
        }
        button.disabled = true;
        try {
            const response = await window.MotoPeakAuth.apiFetch('/cart/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ product_id: id, quantity: 1 }),
            });
            if (!response.ok) {
                throw new Error(await utils.readErrorMessage(response, 'Не удалось добавить товар'));
            }
            showAddedMessage();
        } catch (error) {
            showFlash(error.message, true);
        } finally {
            button.disabled = false;
        }
    }

    function renderProduct(p) {
        document.title = p.name + ' — MotoPeak';
        if (titleEl) titleEl.textContent = p.name;
        if (crumbEl) crumbEl.textContent = p.name;

        container.innerHTML =
            '<div class="item-image">' +
                '<img src="/' + utils.escapeHtml(p.image_url || '') + '" alt="' +
                    utils.escapeHtml(p.name) + '" class="product-img">' +
            '</div>' +
            '<div class="item-details">' +
                '<p class="price" data-price-rub="' + p.price + '">' +
                    utils.formatPrice(p.price) + '</p>' +
                '<h2>Характеристики</h2>' +
                '<ul class="specs-list">' +
                    '<li><strong>Категория прав:</strong> ' + utils.escapeHtml(p.category) + '</li>' +
                    '<li><strong>Объём двигателя:</strong> ' + p.engine_volume + ' см³</li>' +
                    '<li><strong>В наличии:</strong> ' + p.stock + ' шт.</li>' +
                '</ul>' +
                '<h2>Описание</h2>' +
                '<p>' + utils.escapeHtml(p.description || '') + '</p>' +
                '<div class="item-guarantees">' +
                    '<span>🛡️ Гарантия 2 года</span>' +
                    '<span>🚚 Доставка от 2 дней</span>' +
                    '<span>🔄 Trade-in</span>' +
                '</div>' +
                '<button class="btn add-to-cart" id="add-to-cart-btn">Добавить в корзину</button>' +
            '</div>';

        document.getElementById('add-to-cart-btn').addEventListener('click', function (ev) {
            addToCart(p.id, ev.currentTarget);
        });
        window.dispatchEvent(new Event('prices-rendered'));
    }

    async function load() {
        if (!Number.isInteger(productId) || productId < 1) {
            showNotFound('Товар не выбран.');
            return;
        }
        try {
            const response = await fetch('/api/products/' + productId);
            if (response.status === 404) throw new Error('Такого товара нет.');
            if (!response.ok) throw new Error('Не удалось загрузить товар.');
            renderProduct(await response.json());
        } catch (error) {
            showNotFound(error.message);
        }
    }

    load();
})();
