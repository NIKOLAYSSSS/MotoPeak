/* Главная: загрузка популярных моделей из API + добавление в корзину. */
(function () {
    'use strict';

    const grid = document.querySelector('.featured .product-grid');
    const flash = document.getElementById('home-flash');
    if (!grid) return;

    const utils = window.MotoPeakUtils;
    const POPULAR_COUNT = 6;

    function showFlash(text, isError) {
        if (!flash) return;
        flash.textContent = text;
        flash.className = 'flash ' + (isError ? 'error' : 'success');
        flash.hidden = false;
        setTimeout(function () { flash.hidden = true; }, 4000);
    }

    function renderCard(product) {
        return (
            '<article class="product-card" data-product-id="' + product.id + '">' +
                '<img src="/' + utils.escapeHtml(product.image_url || '') + '" alt="' +
                    utils.escapeHtml(product.name) + '" class="product-img">' +
                '<h3>' + utils.escapeHtml(product.name) + '</h3>' +
                '<p class="specs">' + utils.escapeHtml(product.category) + ' | ' +
                    product.engine_volume + ' см³</p>' +
                '<p class="price" data-price-rub="' + product.price + '">' +
                    utils.formatPrice(product.price) + '</p>' +
                '<a href="/item.html?id=' + product.id + '" class="btn">Подробнее</a>' +
                '<button class="btn btn-secondary add-to-cart" ' +
                    'data-product-id="' + product.id + '">В корзину</button>' +
            '</article>'
        );
    }

    async function addToCart(productId, button) {
        if (!window.MotoPeakAuth.getUser()) {
            window.MotoPeakAuth.goToLogin();
            return;
        }
        button.disabled = true;
        try {
            const response = await window.MotoPeakAuth.apiFetch('/cart/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ product_id: productId, quantity: 1 }),
            });
            if (!response.ok) {
                throw new Error(await utils.readErrorMessage(response, 'Не удалось добавить товар'));
            }
            showFlash('Товар добавлен в корзину', false);
        } catch (error) {
            showFlash(error.message, true);
        } finally {
            button.disabled = false;
        }
    }

    async function load() {
        try {
            const response = await fetch('/api/products/');
            if (!response.ok) throw new Error('Не удалось загрузить популярные модели');
            const products = await response.json();
            const popular = products.slice(0, POPULAR_COUNT);
            grid.innerHTML = popular.map(renderCard).join('');
            window.dispatchEvent(new Event('prices-rendered'));
        } catch (error) {
            grid.innerHTML = '<p class="flash error">' + utils.escapeHtml(error.message) + '</p>';
        }
    }

    grid.addEventListener('click', function (event) {
        const button = event.target.closest('.add-to-cart');
        if (!button) return;
        addToCart(Number(button.dataset.productId), button);
    });

    load();
})();