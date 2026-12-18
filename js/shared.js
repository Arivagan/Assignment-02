(() => {
  'use strict';

  const BAG_KEY = 'citra-bag-v2';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let lastFocus = null;

  const readStore = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  };
  const writeStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const money = value => `$${Number(value).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

  function toast(message, type = 'success') {
    const stack = $('[data-toast-stack]');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = `toast ${type === 'error' ? 'error' : ''}`;
    item.setAttribute('role', type === 'error' ? 'alert' : 'status');
    item.textContent = message;
    stack.append(item);
    window.setTimeout(() => item.remove(), 3600);
  }

  function getBag() {
    const bag = readStore(BAG_KEY, []);
    return Array.isArray(bag) ? bag.filter(item => item && item.id && Number(item.price) >= 0 && Number(item.quantity) > 0) : [];
  }

  function saveBag(bag) {
    writeStore(BAG_KEY, bag);
    renderBag();
    window.dispatchEvent(new CustomEvent('citra:bagchange', { detail: bag }));
  }

  function addToBag(product, quantity = 1) {
    if (!product || !product.id || !Number.isFinite(Number(product.price))) return;
    const bag = getBag();
    const existing = bag.find(item => item.id === product.id);
    if (existing) existing.quantity += Math.max(1, Number(quantity) || 1);
    else bag.push({ id: product.id, name: product.name, category: product.category || '', price: Number(product.price), quantity: Math.max(1, Number(quantity) || 1), image: product.image || 'assets/hero-still-life.png' });
    saveBag(bag);
    toast(`${product.name} added to your bag.`);
  }

  function openBag() {
    const layer = $('[data-bag-layer]');
    if (!layer) return;
    lastFocus = document.activeElement;
    layer.hidden = false;
    document.body.classList.add('has-overlay');
    $('[data-bag-close]', layer)?.focus();
    renderBag();
  }

  function closeBag() {
    const layer = $('[data-bag-layer]');
    if (!layer || layer.hidden) return;
    layer.hidden = true;
    document.body.classList.remove('has-overlay');
    lastFocus?.focus?.();
  }

  function renderBag() {
    const bag = getBag();
    const count = bag.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = bag.reduce((sum, item) => sum + item.price * item.quantity, 0);
    $$('[data-bag-count]').forEach(node => { node.textContent = `( ${count} )`; });
    $$('[data-drawer-count]').forEach(node => { node.textContent = `( ${count} )`; });
    const total = $('[data-bag-subtotal]');
    if (total) total.textContent = money(subtotal);
    const copy = $('[data-shipping-copy]');
    if (copy) { copy.textContent = subtotal >= 80 ? 'Yay! Your order ships free.' : `Add ${money(80 - subtotal)} for free shipping.`; copy.classList.toggle('is-free', subtotal >= 80); }
    const progress = $('[data-shipping-progress]');
    if (progress) progress.style.width = `${Math.min(100, subtotal / 80 * 100)}%`;
    const lines = $('[data-bag-lines]');
    if (!lines) return;
    lines.replaceChildren();
    if (!bag.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-bag';
      empty.textContent = 'Your bag is waiting for something lovely.';
      lines.append(empty);
      return;
    }
    bag.forEach(item => {
      const row = document.createElement('article');
      row.className = 'bag-line';
      row.innerHTML = `<div class="bag-line-thumb"><img alt=""></div><div class="bag-line-main"><div class="bag-line-title"></div><div class="bag-line-category"></div><div class="bag-line-actions"><button type="button" aria-label="Decrease quantity" data-bag-quantity="-" data-id="${encodeURIComponent(item.id)}">−</button><span>${item.quantity}</span><button type="button" aria-label="Increase quantity" data-bag-quantity="+" data-id="${encodeURIComponent(item.id)}">+</button><button class="bag-remove" type="button" data-bag-remove="${encodeURIComponent(item.id)}">×</button></div></div><strong>${money(item.price * item.quantity)}</strong>`;
      const thumbnail = $('.bag-line-thumb img', row); thumbnail.src = item.image || 'assets/hero-still-life.png'; thumbnail.alt = item.name;
      $('.bag-line-title', row).textContent = item.name;
      $('.bag-line-category', row).textContent = item.category || 'Handmade';
      lines.append(row);
    });
  }

  document.addEventListener('click', event => {
    if (event.target.closest('[data-bag-open]')) openBag();
    if (event.target.closest('[data-bag-close]')) closeBag();
    const quantityButton = event.target.closest('[data-bag-quantity]');
    if (quantityButton) {
      const id = decodeURIComponent(quantityButton.dataset.id);
      const bag = getBag();
      const item = bag.find(entry => entry.id === id);
      if (item) {
        item.quantity += quantityButton.dataset.bagQuantity === '+' ? 1 : -1;
        saveBag(bag.filter(entry => entry.quantity > 0));
        toast(item.quantity > 0 ? 'Bag quantity updated.' : 'Item removed from your bag.');
      }
    }
    const removeButton = event.target.closest('[data-bag-remove]');
    if (removeButton) {
      const id = decodeURIComponent(removeButton.dataset.bagRemove);
      saveBag(getBag().filter(item => item.id !== id));
      toast('Item removed from your bag.');
    }
    if (event.target.closest('[data-checkout]')) {
      const bag = getBag();
      if (!bag.length) { toast('Your bag is empty.', 'error'); return; }
      const order = Math.floor(100000 + Math.random() * 900000);
      saveBag([]);
      closeBag();
      toast(`Thank you! Your order number is #${order}.`);
    }
    const menuButton = event.target.closest('[data-menu-toggle]');
    if (menuButton) {
      const nav = $('[data-main-nav]');
      const open = !nav?.classList.contains('is-open');
      nav?.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menuButton.textContent = open ? '×' : '☰';
    }
    if (event.target.closest('[data-back-to-top]')) window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeBag();
  });
  window.addEventListener('storage', event => { if (event.key === BAG_KEY) renderBag(); });
  window.addEventListener('scroll', () => $('[data-back-to-top]')?.classList.toggle('is-visible', window.scrollY > 450), { passive: true });
  $$('[data-current-year]').forEach(node => { node.textContent = String(new Date().getFullYear()); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    $$('.reveal').forEach(node => observer.observe(node));
  } else $$('.reveal').forEach(node => node.classList.add('is-visible'));

  window.Citra = { addToBag, getBag, saveBag, readStore, writeStore, money, toast, renderBag };
  renderBag();
})();
