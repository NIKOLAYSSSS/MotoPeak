/* Корзина и история заказов: загрузка из API, изменение количества, оформление. */
(function () {
    'use strict';

    const container = document.getElementById('cart-container');
    if (!container) return;

    const ordersSection = document.getElementById('orders-section');
    const ordersContainer = document.getElementById('orders-container');
    const flash = document.getElementById('cart-flash');
    const utils = window.MotoPeakUtils;
    const auth = window.MotoPeakAuth;
    const ORDER_STATUSES = { new: 'Новый' };

    function showFlash(text, isError) {
        if (!flash) return;
        flash.textContent = text;
        flash.className = 'flash ' + (isError ? 'error' : 'success');
        flash.hidden = false;
    }

    function renderEmpty() {
        container.innerHTML =
            '<div class="flash">Корзина пуста. ' +
                '<a href="/catalog.html">Перейти в каталог</a>.</div>';
    }

    function renderLoginRequired() {
        container.innerHTML =
            '<div class="flash">Чтобы увидеть корзину, ' +
                '<a href="/login.html?redirect=' + encodeURIComponent('/cart.html') +
                '">войдите в аккаунт</a>.</div>';
    }

    function renderItems(items) {
        if (items.length === 0) { renderEmpty(); return; }
        const total = items.reduce(function (sum, it) {
            return sum + it.product.price * it.quantity;
        }, 0);

        let rows = '';
        items.forEach(function (it) {
            rows +=
                '<tr data-item-id="' + it.id + '">' +
                    '<td>' + utils.escapeHtml(it.product.name) + '</td>' +
                    '<td>' + utils.formatPrice(it.product.price) + '</td>' +
                    '<td>' +
                        '<div class="qty-controls">' +
                            '<button class="btn btn-small qty-dec" data-item-id="' + it.id + '">−</button>' +
                            '<span class="qty-value">' + it.quantity + '</span>' +
                            '<button class="btn btn-small qty-inc" data-item-id="' + it.id + '">+</button>' +
                            '<button class="btn btn-small btn-danger cart-remove" data-item-id="' + it.id + '">×</button>' +
                        '</div>' +
                    '</td>' +
                    '<td>' + utils.formatPrice(it.product.price * it.quantity) + '</td>' +
                '</tr>';
        });

        container.innerHTML =
            '<table class="cart-table">' +
                '<thead><tr>' +
                    '<th>Товар</th><th>Цена</th><th>Количество</th><th>Итого</th>' +
                '</tr></thead>' +
                '<tbody>' + rows + '</tbody>' +
                '<tfoot><tr>' +
                    '<td colspan="3" class="text-right"><strong>Итого к оплате:</strong></td>' +
                    '<td><strong>' + utils.formatPrice(total) + '</strong></td>' +
                '</tr></tfoot>' +
            '</table>' +
            '<div class="cart-actions">' +
                '<a href="/catalog.html" class="btn btn-secondary">Продолжить покупки</a>' +
                '<button class="btn" id="checkout-btn">Оформить заказ</button>' +
            '</div>';

        document.getElementById('checkout-btn').addEventListener('click', checkout);
    }

    // Сервер хранит время в UTC без указания зоны.
    function formatOrderDate(isoString) {
        const hasZone = /[zZ]|[+-]\d\d:\d\d$/.test(isoString);
        return new Date(hasZone ? isoString : isoString + 'Z').toLocaleString('ru-RU');
    }

    function renderOrders(orders) {
        if (orders.length === 0) {
            ordersContainer.innerHTML = '<p class="empty-message">Заказов пока нет.</p>';
            return;
        }
        let rows = '';
        orders.forEach(function (order) {
            const composition = order.items.map(function (item) {
                return utils.escapeHtml(item.product.name) + ' × ' + item.quantity;
            }).join('<br>');
            const status = ORDER_STATUSES[order.status] || order.status;
            rows +=
                '<tr>' +
                    '<td>' + order.id + '</td>' +
                    '<td>' + formatOrderDate(order.created_at) + '</td>' +
                    '<td>' + composition + '</td>' +
                    '<td>' + utils.formatPrice(order.total) + '</td>' +
                    '<td>' + utils.escapeHtml(status) + '</td>' +
                '</tr>';
        });
        ordersContainer.innerHTML =
            '<table class="cart-table">' +
                '<thead><tr>' +
                    '<th>№</th><th>Дата</th><th>Состав</th><th>Сумма</th><th>Статус</th>' +
                '</tr></thead>' +
                '<tbody>' + rows + '</tbody>' +
            '</table>';
    }

    async function loadOrders() {
        try {
            const response = await auth.apiFetch('/orders/');
            if (!response.ok) {
                throw new Error(await utils.readErrorMessage(response, 'Не удалось загрузить заказы'));
            }
            renderOrders(await response.json());
            ordersSection.hidden = false;
        } catch (error) {
            showFlash(error.message, true);
        }
    }

    async function loadCart() {
        // Пока неизвестно, вошёл ли пользователь, ничего не показываем.
        if (!auth.isReady()) return;
        if (!auth.getUser()) {
            renderLoginRequired();
            ordersSection.hidden = true;
            return;
        }
        try {
            const response = await auth.apiFetch('/cart/');
            if (!response.ok) {
                throw new Error(await utils.readErrorMessage(response, 'Не удалось загрузить корзину'));
            }
            renderItems(await response.json());
            loadOrders();
        } catch (error) {
            showFlash(error.message, true);
        }
    }

    async function changeCart(itemId, request) {
        try {
            const response = await auth.apiFetch('/cart/items/' + itemId, request);
            if (!response.ok) {
                throw new Error(await utils.readErrorMessage(response, 'Не удалось изменить корзину'));
            }
        } catch (error) {
            showFlash(error.message, true);
        }
        loadCart();
    }

    function updateQuantity(itemId, delta) {
        const row = container.querySelector('tr[data-item-id="' + itemId + '"]');
        if (!row) return;
        const newQty = Number(row.querySelector('.qty-value').textContent) + delta;
        if (newQty <= 0) {
            changeCart(itemId, { method: 'DELETE' });
        } else {
            changeCart(itemId, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: newQty }),
            });
        }
    }

    async function checkout() {
        try {
            const response = await auth.apiFetch('/orders/', { method: 'POST' });
            if (!response.ok) {
                throw new Error(await utils.readErrorMessage(response, 'Не удалось оформить заказ'));
            }
            const order = await response.json();
            showFlash('Заказ №' + order.id + ' оформлен. Сумма: ' +
                utils.formatPrice(order.total), false);
        } catch (error) {
            showFlash(error.message, true);
        }
        loadCart();
    }

    container.addEventListener('click', function (event) {
        const inc = event.target.closest('.qty-inc');
        const dec = event.target.closest('.qty-dec');
        const remove = event.target.closest('.cart-remove');
        if (inc) updateQuantity(Number(inc.dataset.itemId), 1);
        else if (dec) updateQuantity(Number(dec.dataset.itemId), -1);
        else if (remove) changeCart(Number(remove.dataset.itemId), { method: 'DELETE' });
    });

    window.addEventListener('motopeak-auth-changed', loadCart);
    loadCart();
})();
