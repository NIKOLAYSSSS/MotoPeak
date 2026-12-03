/* Каталог: загрузка с сервера, фильтры, сортировка, добавление в корзину. */
(function () {
    'use strict';

    const form = document.getElementById('filter-form');
    const grid = document.querySelector('.product-grid');
    if (!form || !grid) return;

    const categorySelect = document.getElementById('category-filter');
    const volumeSelect = document.getElementById('volume-filter');
    const sortSelect = document.getElementById('sort-filter');
    const priceMinInput = document.getElementById('price-min');
    const priceMaxInput = document.getElementById('price-max');
    const countElement = document.getElementById('result-count');
    const emptyMessage = document.getElementById('empty-message');
    const flash = document.getElementById('catalog-flash');

    const utils = window.MotoPeakUtils;
    const subtitle = document.getElementById('catalog-subtitle');
    let products = [];
    let originalOrder = [];
    const VOLUME_RANGES = {
        all: { min: -1, max: Infinity },
        '125': { min: -1, max: 125 },
        '400': { min: 125, max: 400 },
        '750': { min: 400, max: 750 },
        max: { min: 750, max: Infinity },
    };

    function showFlash(text, isError) {
        if (!flash) return;
        flash.textContent = text;
        flash.className = 'flash ' + (isError ? 'error' : 'success');
        flash.hidden = false;
        setTimeout(function () { flash.hidden = true; }, 4000);
    }

    function cardHtml(product) {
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

    function render(list) {
        grid.innerHTML = list.map(cardHtml).join('');
        if (countElement) {
            countElement.textContent = 'Найдено моделей: ' + list.length +
                ' из ' + products.length;
        }
        if (emptyMessage) emptyMessage.hidden = list.length > 0;
        window.dispatchEvent(new Event('prices-rendered'));
    }

    function readPrice(input) {
        const raw = input.value.trim();
        // В числовом поле нечисловой ввод даёт пустое value и badInput.
        if (input.validity.badInput) return { value: null, error: 'Введите число.' };
        if (raw === '') return { value: null, error: '' };
        const n = Number(raw);
        if (Number.isNaN(n)) return { value: null, error: 'Введите число.' };
        if (n < 0) return { value: null, error: 'Цена не может быть отрицательной.' };
        return { value: n, error: '' };
    }

    function applyFilters() {
        window.FormValidation.clearFormErrors(form);
        const min = readPrice(priceMinInput);
        const max = readPrice(priceMaxInput);
        if (min.error) window.FormValidation.showFieldError(priceMinInput, min.error);
        if (max.error) window.FormValidation.showFieldError(priceMaxInput, max.error);
        if (min.error || max.error) return;
        if (min.value !== null && max.value !== null && min.value > max.value) {
            window.FormValidation.showFieldError(priceMaxInput, 'Максимум не может быть меньше минимума.');
            return;
        }

        const range = VOLUME_RANGES[volumeSelect.value];
        let list = products.filter(function (p) {
            return (categorySelect.value === 'all' || p.category === categorySelect.value)
                && p.engine_volume > range.min && p.engine_volume <= range.max
                && (min.value === null || p.price >= min.value)
                && (max.value === null || p.price <= max.value);
        });

        const mode = sortSelect.value;
        if (mode === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
        else if (mode === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
        else list.sort(function (a, b) {
            return originalOrder.indexOf(a.id) - originalOrder.indexOf(b.id);
        });

        render(list);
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

    grid.addEventListener('click', function (event) {
        const button = event.target.closest('.add-to-cart');
        if (!button) return;
        addToCart(Number(button.dataset.productId), button);
    });

    form.addEventListener('submit', function (event) { event.preventDefault(); applyFilters(); });
    form.addEventListener('reset', function () {
        window.FormValidation.clearFormErrors(form);
        setTimeout(applyFilters, 0);
    });
    [categorySelect, volumeSelect, sortSelect].forEach(function (s) {
        s.addEventListener('change', applyFilters);
    });

    (async function init() {
        try {
            const response = await fetch('/api/products/');
            if (!response.ok) throw new Error('Не удалось загрузить каталог');
            products = await response.json();
            originalOrder = products.map(function (p) { return p.id; });
            if (subtitle) subtitle.textContent = 'Моделей в каталоге: ' + products.length;
            applyFilters();
        } catch (error) {
            grid.innerHTML = '<p class="flash error">' + utils.escapeHtml(error.message) + '</p>';
        }
    })();
})();