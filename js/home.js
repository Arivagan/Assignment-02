(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const finishes = $$('.finish-dot');
  const testimonials = [
    { quote: 'Beautifully wrapped, and the dried orange peel in the box smelled amazing. A gift that felt like a hug.', author: '— Nimal P., Galle' },
    { quote: 'The peach vase changed the whole mood of our living room. It feels like golden hour all day long.', author: '— Amara L., Colombo' },
    { quote: 'Our cups are a joy to use every morning. You can feel the care in every handmade detail.', author: '— Anjali R., Kandy' }
  ];
  const collections = [
    { name: 'Small rituals', copy: 'Tableware, candles and tiny details for slow mornings.', cat: 'tableware', image: 'assets/collection-citrus.png' },
    { name: 'Quiet botanicals', copy: 'Vases and dried stems for a softer, slower room.', cat: 'botanicals', image: 'assets/studio-vase.png' },
    { name: 'Glow & scent', copy: 'A little warm light and fragrance for the evening.', cat: 'candles', image: 'assets/morning-look.png' }
  ];
  const oranges = [
    { name: 'Valencia', size: 'Medium · sweet', filter: 'none', scale: '1' },
    { name: 'Blood orange', size: 'Small · berry notes', filter: 'hue-rotate(315deg) saturate(1.15)', scale: '.9' },
    { name: 'Navel', size: 'Large · bright and juicy', filter: 'hue-rotate(8deg) saturate(1.2)', scale: '1.08' }
  ];
  let testimonialIndex = 0;
  let orangeIndex = 0;
  let sliderTimer;

  const hour = new Date().getHours();
  $('#greeting').textContent = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  finishes.forEach(button => button.addEventListener('click', () => {
    finishes.forEach(dot => { dot.classList.toggle('is-selected', dot === button); dot.setAttribute('aria-pressed', String(dot === button)); });
    $('[data-finish-label]').textContent = button.dataset.finish;
    const finishImage = $('[data-finish-image]');
    finishImage.src = button.dataset.image || 'assets/hero-still-life.png';
    finishImage.alt = `Illustrated handmade ceramic vases in ${button.dataset.finish} finish, dried botanicals and oranges`;
  }));

  const counters = $$('[data-count-to]');
  const animateCounter = node => {
    if (node.dataset.counted) return;
    node.dataset.counted = 'true';
    const target = Number(node.dataset.countTo);
    const start = performance.now();
    const duration = 1100;
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      const current = Math.floor(target * (1 - (1 - progress) ** 3));
      node.textContent = target >= 1000 ? `${(current / 1000).toFixed(current >= target ? 0 : 1).replace(/\.0$/, '')}k${current >= target ? '+' : ''}` : String(current);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { animateCounter(entry.target); counterObserver.unobserve(entry.target); }
    }), { threshold: .5 });
    counters.forEach(node => counterObserver.observe(node));
  } else counters.forEach(animateCounter);

  const dotsHost = $('[data-quote-dots]');
  testimonials.forEach((_, index) => {
    const button = document.createElement('button');
    button.type = 'button'; button.setAttribute('aria-label', `Show testimonial ${index + 1}`);
    button.addEventListener('click', () => showTestimonial(index)); dotsHost.append(button);
  });
  function showTestimonial(index) {
    testimonialIndex = (index + testimonials.length) % testimonials.length;
    $('[data-quote]').textContent = testimonials[testimonialIndex].quote;
    $('[data-quote-author]').textContent = testimonials[testimonialIndex].author;
    $$('.quote-dots button').forEach((button, i) => button.setAttribute('aria-current', String(i === testimonialIndex)));
  }
  $('[data-quote-prev]').addEventListener('click', () => showTestimonial(testimonialIndex - 1));
  $('[data-quote-next]').addEventListener('click', () => showTestimonial(testimonialIndex + 1));
  const slider = $('[data-testimonial-slider]');
  const startAutoplay = () => { window.clearInterval(sliderTimer); sliderTimer = window.setInterval(() => showTestimonial(testimonialIndex + 1), 5000); };
  slider.addEventListener('mouseenter', () => window.clearInterval(sliderTimer));
  slider.addEventListener('mouseleave', startAutoplay);
  slider.addEventListener('focusin', () => window.clearInterval(sliderTimer));
  slider.addEventListener('focusout', startAutoplay);
  showTestimonial(0); startAutoplay();

  const collectionDots = $('[data-collection-dots]');
  collections.forEach((item, index) => {
    const button = document.createElement('button'); button.type = 'button'; button.setAttribute('aria-label', `Show ${item.name}`);
    button.addEventListener('click', () => {
      $('[data-collection-name]').textContent = item.name;
      $('[data-collection-copy]').textContent = item.copy;
      $('[data-collection-link]').href = `shop.html?cat=${item.cat}`;
      $('[data-collection-link] img').src = item.image;
      $('[data-collection-link] img').alt = `${item.name} collection`;
      $$('.pagination-dots button').forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    });
    collectionDots.append(button);
  });
  $$('.pagination-dots button').forEach((dot, index) => dot.setAttribute('aria-current', String(index === 0)));

  function showOrange(index) {
    orangeIndex = (index + oranges.length) % oranges.length;
    const orange = oranges[orangeIndex];
    $('[data-orange-name]').textContent = orange.name;
    $('[data-orange-size]').textContent = orange.size;
    const image = $('[data-orange-image]'); image.style.filter = orange.filter; image.style.transform = `scale(${orange.scale})`;
    image.alt = `Illustrated ${orange.name} orange`;
  }
  $('[data-orange-prev]').addEventListener('click', () => showOrange(orangeIndex - 1));
  $('[data-orange-next]').addEventListener('click', () => showOrange(orangeIndex + 1));

  const vaseImage = $('[data-vase-image]');
  const swatches = $$('.swatches [data-swatch]');
  const filters = ['none', 'hue-rotate(330deg) saturate(.9)', 'hue-rotate(55deg) saturate(.65)', 'grayscale(.12) sepia(.12)', 'hue-rotate(345deg) saturate(1.2)'];
  swatches.forEach((button, index) => button.addEventListener('click', () => {
    swatches.forEach(swatch => { swatch.setAttribute('aria-pressed', String(swatch === button)); });
    $('[data-product-finish]').textContent = button.dataset.swatch;
    vaseImage.style.filter = filters[index];
  }));

  const homeProducts = {
    vase: { id: 'amber-bud-vase', name: 'Amber bud vase', category: 'Vases', price: 48, image: 'assets/amber-bud-vase.png' },
    bowl: { id: 'citrus-serving-bowl', name: 'Citrus fruit bowl', category: 'Tableware', price: 56, image: 'assets/studio-bowl.png' },
    set: { id: 'morning-set', name: 'Morning set', category: 'Sets', price: 96, image: 'assets/morning-look.png' }
  };
  $('[data-add-vase]').addEventListener('click', () => window.Citra.addToBag(homeProducts.vase));
  $('[data-add-bowl]').addEventListener('click', () => window.Citra.addToBag(homeProducts.bowl));
  $('[data-add-set]').addEventListener('click', () => window.Citra.addToBag(homeProducts.set));

  $('[data-read-more]').addEventListener('click', event => {
    const tips = $('[data-extra-tips]');
    const expand = tips.hidden;
    tips.hidden = !expand;
    event.currentTarget.textContent = expand ? 'Show less' : 'Read the journal';
    $('[data-reading-time]').textContent = expand ? '08' : '05';
  });

  const newsletter = $('[data-newsletter]');
  newsletter.addEventListener('submit', event => {
    event.preventDefault();
    const input = $('[name="email"]', newsletter);
    const message = $('[data-newsletter-message]');
    const email = input.value.trim().toLowerCase();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    message.dataset.state = valid ? 'success' : 'error';
    if (!valid) {
      message.textContent = 'Please enter a valid email address.';
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.focus(); return;
    }
    const storedEmails = window.Citra.readStore('citra-newsletter-emails', []);
    const emails = Array.isArray(storedEmails) ? storedEmails : [];
    if (emails.includes(email)) { message.textContent = 'You’re already on the list.'; return; }
    emails.push(email); window.Citra.writeStore('citra-newsletter-emails', emails);
    message.textContent = 'Welcome to the Citra letter!'; newsletter.reset();
  });
})();
