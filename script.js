/* ============================================
   SUPER MALA - SCRIPT.JS
   Carrinho de compras com persistência em localStorage
   Autor: Dev Sênior
   ============================================ */

(function () {
    'use strict';

    /* --------------------------------------------
       CONSTANTES E ESTADO
       -------------------------------------------- */
    const STORAGE_KEY = 'supermala_cart_v1';
    const CURRENCY = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

    // Estado do carrinho: array de { id, name, price, qty }
    let cart = [];

    /* --------------------------------------------
       REFERÊNCIAS DOM (cache para performance)
       -------------------------------------------- */
    const dom = {
        cartBtn: document.getElementById('cart-btn'),
        cartModal: document.getElementById('cart-modal'),
        closeCartBtn: document.getElementById('close-cart'),
        cartItemsContainer: document.getElementById('cart-items'),
        cartCount: document.getElementById('cart-count'),
        cartTotal: document.getElementById('cart-total-price'),
        checkoutBtn: document.getElementById('checkout-btn'),
        addButtons: document.querySelectorAll('.btn-add-to-cart')
    };

    /* --------------------------------------------
       PERSISTÊNCIA (localStorage)
       -------------------------------------------- */
    function loadCart() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            // Sanitização: garante que cada item tem os campos esperados
            return parsed.filter(item =>
                item &&
                typeof item.id !== 'undefined' &&
                typeof item.name === 'string' &&
                typeof item.price === 'number' &&
                typeof item.qty === 'number' &&
                item.qty > 0
            );
        } catch (err) {
            console.warn('[SuperMala] Falha ao carregar carrinho:', err);
            return [];
        }
    }

    function saveCart() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch (err) {
            console.warn('[SuperMala] Falha ao salvar carrinho:', err);
        }
    }

    /* --------------------------------------------
       UTILITÁRIOS
       -------------------------------------------- */
    // Escapa texto para evitar XSS ao inserir via innerHTML
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatPrice(value) {
        return CURRENCY.format(value);
    }

    function getTotal() {
        return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    }

    function getTotalItems() {
        return cart.reduce((sum, item) => sum + item.qty, 0);
    }

    /* --------------------------------------------
       AÇÕES DO CARRINHO
       -------------------------------------------- */
    function addToCart(id, name, price) {
        const numericId = String(id);
        const numericPrice = Number(price);

        if (!name || isNaN(numericPrice) || numericPrice <= 0) {
            console.warn('[SuperMala] Dados inválidos ao adicionar produto.');
            return;
        }

        const existing = cart.find(item => item.id === numericId);
        if (existing) {
            existing.qty += 1;
        } else {
            cart.push({ id: numericId, name, price: numericPrice, qty: 1 });
        }

        saveCart();
        render();
        pulseCartIcon();
    }

    function removeFromCart(id) {
        cart = cart.filter(item => item.id !== String(id));
        saveCart();
        render();
    }

    function changeQty(id, delta) {
        const item = cart.find(i => i.id === String(id));
        if (!item) return;

        item.qty += delta;

        if (item.qty <= 0) {
            removeFromCart(id);
            return;
        }

        saveCart();
        render();
    }

    /* --------------------------------------------
       RENDERIZAÇÃO
       -------------------------------------------- */
    function render() {
        renderCount();
        renderTotal();
        renderItems();
    }

    function renderCount() {
        const total = getTotalItems();
        dom.cartCount.textContent = total;

        // Esconde badge se zerado
        dom.cartCount.style.display = total > 0 ? 'flex' : 'none';
    }

    function renderTotal() {
        dom.cartTotal.textContent = formatPrice(getTotal());
    }

    function renderItems() {
        // Vazio
        if (cart.length === 0) {
            dom.cartItemsContainer.innerHTML =
                '<p class="empty-cart-msg">Seu carrinho está vazio.</p>';
            dom.checkoutBtn.disabled = true;
            dom.checkoutBtn.style.opacity = '0.5';
            dom.checkoutBtn.style.cursor = 'not-allowed';
            return;
        }

        dom.checkoutBtn.disabled = false;
        dom.checkoutBtn.style.opacity = '1';
        dom.checkoutBtn.style.cursor = 'pointer';

        // Monta HTML (com sanitização)
        const html = cart.map(item => `
            <div class="cart-item" data-id="${escapeHtml(item.id)}">
                <div class="cart-item-info">
                    <h4>${escapeHtml(item.name)}</h4>
                    <div class="item-price">${formatPrice(item.price)}</div>
                    <div class="cart-item-qty">
                        <button class="qty-btn" data-action="dec" aria-label="Diminuir quantidade de ${escapeHtml(item.name)}">−</button>
                        <span class="qty-display">${item.qty}</span>
                        <button class="qty-btn" data-action="inc" aria-label="Aumentar quantidade de ${escapeHtml(item.name)}">+</button>
                    </div>
                </div>
                <button class="remove-item" data-action="remove" aria-label="Remover ${escapeHtml(item.name)} do carrinho">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `).join('');

        dom.cartItemsContainer.innerHTML = html;
    }

    /* --------------------------------------------
       FEEDBACK VISUAL
       -------------------------------------------- */
    function pulseCartIcon() {
        dom.cartBtn.animate(
            [
                { transform: 'scale(1)' },
                { transform: 'scale(1.2)' },
                { transform: 'scale(1)' }
            ],
            { duration: 350, easing: 'ease-out' }
        );
    }

    function showButtonFeedback(button) {
        const originalHtml = button.innerHTML;
        button.classList.add('added');
        button.innerHTML = '<i class="fas fa-check"></i> Adicionado!';
        button.disabled = true;

        setTimeout(() => {
            button.classList.remove('added');
            button.innerHTML = originalHtml;
            button.disabled = false;
        }, 1200);
    }

    /* --------------------------------------------
       MODAL (abrir/fechar com acessibilidade)
       -------------------------------------------- */
    function openCart() {
        dom.cartModal.classList.add('open');
        document.body.style.overflow = 'hidden';
        dom.closeCartBtn.focus();
    }

    function closeCart() {
        dom.cartModal.classList.remove('open');
        document.body.style.overflow = '';
        dom.cartBtn.focus();
    }

    /* --------------------------------------------
       EVENT LISTENERS
       -------------------------------------------- */
    function bindEvents() {
        // Adicionar ao carrinho
        dom.addButtons.forEach(button => {
            button.addEventListener('click', function () {
                const id = this.dataset.id;
                const name = this.dataset.name;
                const price = this.dataset.price;
                addToCart(id, name, price);
                showButtonFeedback(this);
            });
        });

        // Abrir carrinho
        dom.cartBtn.addEventListener('click', openCart);

        // Fechar carrinho (botão X)
        dom.closeCartBtn.addEventListener('click', closeCart);

        // Fechar clicando no backdrop
        dom.cartModal.addEventListener('click', function (e) {
            if (e.target === dom.cartModal) closeCart();
        });

        // Fechar com ESC
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && dom.cartModal.classList.contains('open')) {
                closeCart();
            }
        });

        // Delegação de eventos para ações dentro do carrinho
        dom.cartItemsContainer.addEventListener('click', function (e) {
            const actionBtn = e.target.closest('[data-action]');
            if (!actionBtn) return;

            const cartItem = actionBtn.closest('.cart-item');
            if (!cartItem) return;

            const id = cartItem.dataset.id;
            const action = actionBtn.dataset.action;

            if (action === 'inc') changeQty(id, 1);
            else if (action === 'dec') changeQty(id, -1);
            else if (action === 'remove') removeFromCart(id);
        });

        // Checkout (placeholder)
        dom.checkoutBtn.addEventListener('click', function () {
            if (cart.length === 0) return;
            const total = formatPrice(getTotal());
            alert(
                `Pedido de ${getTotalItems()} item(ns) no valor de ${total}.\n\n` +
                'Esta é uma demonstração. Integre com seu gateway de pagamento ' +
                '(Mercado Pago, PagSeguro, Stripe, etc.) para finalizar a venda real.'
            );
        });
    }

    /* --------------------------------------------
       INICIALIZAÇÃO
       -------------------------------------------- */
    function init() {
        cart = loadCart();
        render();
        bindEvents();
        console.info('[SuperMala] Loja inicializada. Carrinho:', cart);
    }

    // DOMContentLoaded por segurança (script está no fim do body, mas garantimos)
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
