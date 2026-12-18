(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const products = [
    { id:'amber-bud-vase', name:'Amber bud vase', price:48, category:'vases', rating:4.9, badge:'Studio pick', description:'Hand-glazed stoneware, 14cm. Perfect for a single stem or dried grass.', size:'14cm × 9cm', material:'Stoneware', image:'assets/amber-bud-vase.png' },
    { id:'chalk-moon-vase', name:'Chalk moon vase', price:64, category:'vases', rating:4.8, badge:'Bestseller', description:'A round, chalky white vessel with a matte mineral glaze. Made for olive branches.', size:'22cm × 22cm', material:'Stoneware', image:'assets/chalk-moon-vase.png' },
    { id:'peach-column-vase', name:'Peach column vase', price:42, category:'vases', rating:4.6, badge:'', description:'Tall and slender in soft peach clay. Lovely in pairs on a shelf.', size:'18cm × 8cm', material:'Peach clay', image:'assets/peach-column-vase.png' },
    { id:'citrus-serving-bowl', name:'Citrus fruit bowl', price:56, category:'tableware', rating:4.9, badge:'New', description:'A wide, deep bowl thrown for piles of seasonal fruit on the kitchen table.', size:'24cm × 9cm', material:'Stoneware', image:'assets/studio-bowl.png' },
    { id:'slow-morning-cup', name:'Morning cup', price:18, category:'tableware', rating:4.7, badge:'', description:'Holds a generous 300ml of tea or coffee. Glazed inside, raw clay outside.', size:'300ml', material:'Stoneware', image:'assets/morning-look.png' },
    { id:'citrus-side-dish', name:'Trinket dish', price:14, category:'tableware', rating:4.5, badge:'', description:'A small shallow dish for rings, keys or a slice of something sweet.', size:'12cm × 2cm', material:'Stoneware', image:'assets/morning-look.png' },
    { id:'golden-hour-candle', name:'Golden hour candle', price:24, category:'candles', rating:4.8, badge:'Bestseller', description:'Soy wax pillar scented with neroli, bergamot and warm amber.', size:'240g · 50 hrs', material:'Soy wax', image:'assets/morning-look.png' },
    { id:'orange-peel-candle', name:'Orange peel tin', price:16, category:'candles', rating:4.4, badge:'', description:'A travel tin candle that smells like peeling a fresh orange.', size:'180g · 35 hrs', material:'Soy wax', image:'assets/morning-look.png' },
    { id:'quiet-stem-bundle', name:'Dried pampas bundle', price:22, category:'botanicals', rating:4.6, badge:'', description:'Fluffy, naturally dried pampas stems that last for years.', size:'5 stems · 45cm', material:'Dried botanicals', image:'assets/studio-vase.png' },
    { id:'dried-olive-stems', name:'Olive stem bunch', price:28, category:'botanicals', rating:4.7, badge:'New', description:'Preserved olive branches with silvery green leaves.', size:'5 stems · 45cm', material:'Dried botanicals', image:'assets/hero-still-life.png' },
    { id:'citrus-botanicals', name:'Dried citrus garland', price:19, category:'botanicals', rating:4.5, badge:'', description:'Slow-dried orange slices strung on cotton twine. Smells like the holidays.', size:'7 slices · 90cm', material:'Dried citrus', image:'assets/collection-citrus.png' },
    { id:'morning-set', name:'Morning set', price:96, category:'sets', rating:5.0, badge:'Save 15%', description:'Two morning cups, a trinket dish and a candle — the full slow-morning ritual.', size:'4 pieces', material:'Stoneware', image:'assets/morning-look.png' }
  ];
  const categories = [['all','All'],['vases','Vases'],['tableware','Tableware'],['candles','Candles'],['botanicals','Botanicals'],['sets','Sets']];
  let selectedCategory = new URLSearchParams(location.search).get('cat') || 'all';
  if (!categories.some(([key]) => key === selectedCategory)) selectedCategory = 'all';
  let currentProduct = null;
  let quickQuantity = 1;
  let modalReturnFocus = null;
  let searchText = '';
  let maxPrice = 100;
  let wishlistOnly = false;
  const money = value => window.Citra.money(value);
  const wishlistKey = 'citra-wishlist-v2';
  const readWishlist = () => {
    const saved = window.Citra.readStore(wishlistKey, []);
    return Array.isArray(saved) ? saved : [];
  };
  const saveWishlist = wishlist => { window.Citra.writeStore(wishlistKey, wishlist); updateWishlistCount(); renderProducts(); };

  function getVisibleProducts() {
    const wishlist = readWishlist();
    let visible = products.filter(product => (selectedCategory === 'all' || product.category === selectedCategory)
      && product.price <= maxPrice && (!wishlistOnly || wishlist.includes(product.id))
      && `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(searchText));
    const sorting = $('[data-sort]').value;
    if (sorting === 'price-asc') visible.sort((a,b) => a.price - b.price);
    else if (sorting === 'price-desc') visible.sort((a,b) => b.price - a.price);
    else if (sorting === 'rating') visible.sort((a,b) => b.rating - a.rating);
    else if (sorting === 'name') visible.sort((a,b) => a.name.localeCompare(b.name));
    return visible;
  }

  function highlight(text, query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!escaped) return text;
    return text.replace(new RegExp(`(${escaped})`, 'ig'), '<mark>$1</mark>');
  }

  function renderFilters() {
    const host = $('[data-category-filters]'); host.replaceChildren();
    const counts = Object.fromEntries(categories.slice(1).map(([key]) => [key, products.filter(p => p.category === key).length]));
    categories.forEach(([key,label]) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'filter-chip';
      button.setAttribute('aria-pressed', String(key === selectedCategory));
      button.textContent = `${label} ${key === 'all' ? products.length : counts[key]}`;
      button.addEventListener('click', () => {
        selectedCategory = key;
        const url = new URL(location.href);
        if (key === 'all') url.searchParams.delete('cat'); else url.searchParams.set('cat', key);
        history.replaceState({}, '', url);
        renderFilters(); renderProducts();
      });
      host.append(button);
    });
  }

  function renderProducts() {
    const visible = getVisibleProducts(); const host = $('[data-product-grid]'); host.replaceChildren();
    const query = searchText.trim();
    visible.forEach(product => {
      const wished = readWishlist().includes(product.id);
      const card = document.createElement('article'); card.className = `product-tile product-${product.id}`;
      card.innerHTML = `<div class="product-visual"><img data-product-image="${product.id}" src="${product.image}" alt="${product.name}">${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}<button type="button" class="icon-button wishlist-button" aria-label="${wished ? 'Remove from' : 'Add to'} wishlist" aria-pressed="${wished}" data-wish="${product.id}">${wished ? '♥' : '♡'}</button></div><div class="product-details"><div class="product-card-head"><span class="product-category">${product.category}</span><span class="product-rating">★ ${product.rating.toFixed(1)}</span></div><h2 class="product-title">${highlight(product.name, query)}</h2><p class="product-description">${highlight(product.description, query)}</p><div class="product-price-row"><strong class="product-price">${money(product.price)}</strong><div class="shop-actions"><button type="button" class="light-button" data-view="${product.id}">View</button><button type="button" class="orange-button" data-add="${product.id}">Add</button></div></div></div>`;
      host.append(card);
    });
    $('[data-result-count]').textContent = `${visible.length} of ${products.length} pieces`;
    $('[data-empty-state]').hidden = visible.length !== 0;
    host.hidden = visible.length === 0;
    updateWishlistCount();
  }

  function updateWishlistCount() { $('[data-wishlist-count]').textContent = `(${readWishlist().length})`; }

  function toggleWishlist(id) {
    const wishlist = readWishlist();
    const wasSaved = wishlist.includes(id);
    saveWishlist(wasSaved ? wishlist.filter(item => item !== id) : [...wishlist, id]);
    window.Citra.toast(wasSaved ? 'Removed from wishlist.' : 'Saved to your wishlist.');
    if (currentProduct?.id === id) {
      $('[data-quick-wishlist]').setAttribute('aria-pressed', String(!wasSaved));
      $('[data-quick-wishlist]').textContent = wasSaved ? '♡' : '♥';
    }
  }

  function openQuickView(id, updateUrl = true) {
    const product = products.find(item => item.id === id);
    if (!product) { window.Citra.toast('We could not find that product.', 'error'); return; }
    currentProduct = product; quickQuantity = 1; modalReturnFocus = document.activeElement;
    $('[data-quick-image]').src = product.image; $('[data-quick-image]').alt = product.name; $('[data-quick-image]').dataset.product = product.id;
    $('[data-quick-category]').textContent = product.category;
    $('[data-quick-rating]').textContent = `★ ${product.rating.toFixed(1)}`;
    $('[data-quick-name]').textContent = product.name; $('[data-quick-price]').textContent = money(product.price);
    $('[data-quick-description]').textContent = product.description;
    $('[data-quick-size]').textContent = product.size; $('[data-quick-material]').textContent = product.material;
    $('[data-quick-quantity]').textContent = String(quickQuantity);
    $('[data-quick-add]').textContent = `Add — ${money(product.price)}`;
    $('[data-quick-wishlist]').setAttribute('aria-pressed', String(readWishlist().includes(id)));
    $('[data-quick-wishlist]').textContent = readWishlist().includes(id) ? '♥' : '♡';
    $('[data-quick-modal]').hidden = false; document.body.classList.add('has-overlay'); $('[data-modal-close]').focus();
    if (updateUrl) { const url = new URL(location.href); url.searchParams.set('product', id); history.pushState({ quickView:true }, '', url); }
  }

  function closeQuickView(updateUrl = true) {
    const modal = $('[data-quick-modal]'); if (modal.hidden) return;
    modal.hidden = true; document.body.classList.remove('has-overlay'); modalReturnFocus?.focus?.();
    if (updateUrl && new URLSearchParams(location.search).has('product')) {
      const url = new URL(location.href); url.searchParams.delete('product'); history.replaceState({}, '', url);
    }
  }

  function updateQuickQuantity(delta) {
    quickQuantity = Math.max(1, Math.min(99, quickQuantity + delta));
    $('[data-quick-quantity]').textContent = String(quickQuantity);
    $('[data-quick-add]').textContent = `Add — ${money(currentProduct.price * quickQuantity)}`;
  }

  document.addEventListener('click', event => {
    const view = event.target.closest('[data-view]'); if (view) openQuickView(view.dataset.view);
    const add = event.target.closest('[data-add]');
    if (add) { const product = products.find(item => item.id === add.dataset.add); window.Citra.addToBag(product); }
    const wish = event.target.closest('[data-wish]'); if (wish) toggleWishlist(wish.dataset.wish);
    if (event.target.closest('[data-modal-close]')) closeQuickView();
    if (event.target.closest('[data-quick-minus]')) updateQuickQuantity(-1);
    if (event.target.closest('[data-quick-plus]')) updateQuickQuantity(1);
    if (event.target.closest('[data-quick-add]') && currentProduct) window.Citra.addToBag(currentProduct, quickQuantity);
    if (event.target.closest('[data-quick-wishlist]') && currentProduct) toggleWishlist(currentProduct.id);
    if (event.target.closest('[data-clear-filters]')) {
      selectedCategory='all'; searchText=''; maxPrice=100; wishlistOnly=false;
      $('[data-product-search]').value=''; $('[data-max-price]').value='100'; $('[data-price-output]').value='$100'; $('[data-wishlist-only]').checked=false;
      $('[data-sort]').value='featured'; history.replaceState({}, '', 'shop.html'); renderFilters(); renderProducts();
    }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeQuickView(); });
  window.addEventListener('popstate', () => {
    const productId = new URLSearchParams(location.search).get('product');
    if (productId) openQuickView(productId, false); else closeQuickView(false);
  });
  window.addEventListener('storage', event => { if (event.key === wishlistKey) renderProducts(); });
  $('[data-product-search]').addEventListener('input', event => { searchText=event.currentTarget.value.trim().toLowerCase(); renderProducts(); });
  $('[data-sort]').addEventListener('change', renderProducts);
  $('[data-max-price]').addEventListener('input', event => { maxPrice=Number(event.currentTarget.value); $('[data-price-output]').value=`$${maxPrice}`; renderProducts(); });
  $('[data-wishlist-only]').addEventListener('change', event => { wishlistOnly=event.currentTarget.checked; renderProducts(); });
  window.CitraShop = { products, openQuickView };
  renderFilters(); renderProducts();
  const requestedProduct = new URLSearchParams(location.search).get('product');
  if (requestedProduct) openQuickView(requestedProduct, false);
})();
