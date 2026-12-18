(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const BOOKING_KEY = 'citra-bookings-v2';
  const openDays = new Set([0,4,5,6]);
  const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const experienceSelect = $('[name="experience"]');
  const guestInput = $('[name="guests"]');
  const dateInput = $('[name="date"]');
  const timeSelect = $('[name="time"]');
  const form = $('[data-booking-form]');
  const timeChoices = [...timeSelect.options].slice(1).map(option => option.value);

  function localISODate(date = new Date()) {
    const year = date.getFullYear(); const month = String(date.getMonth()+1).padStart(2,'0'); const day = String(date.getDate()).padStart(2,'0');
    return `${year}-${month}-${day}`;
  }
  function parseDate(value) {
    const [year,month,day] = value.split('-').map(Number);
    return new Date(year, month-1, day);
  }
  function readBookings() {
    const bookings = window.Citra.readStore(BOOKING_KEY, []);
    return Array.isArray(bookings) ? bookings.filter(item => item && item.id && item.date) : [];
  }
  function saveBookings(bookings) {
    window.Citra.writeStore(BOOKING_KEY, bookings);
    renderBookings();
    window.dispatchEvent(new CustomEvent('citra:bookingschange'));
  }
  function experiencePrice() {
    const selected = experienceSelect.selectedOptions[0];
    const base = Number(selected?.dataset.price || 0);
    if (experienceSelect.value === 'Pottery for two') return base;
    return base * Math.max(1, Number(guestInput.value) || 1);
  }
  function updateTotal() { $('[data-booking-total]').textContent = window.Citra.money(experiencePrice()); }

  function updateLiveHours() {
    const now = new Date(); const day = now.getDay(); const minutes = now.getHours()*60 + now.getMinutes();
    const open = openDays.has(day) && minutes >= 600 && minutes < 1080;
    const status = $('[data-open-status]');
    status.classList.toggle('is-open', open);
    if (open) status.textContent = minutes >= 1050 ? 'Closing soon · closes at 6pm' : 'Open now · closes at 6pm';
    else {
      let next = new Date(now); next.setHours(10,0,0,0);
      if (openDays.has(day) && minutes < 600) { /* today is the next opening day */ }
      else {
        next.setDate(next.getDate()+1);
        while (!openDays.has(next.getDay())) next.setDate(next.getDate()+1);
      }
      status.textContent = `Closed · opens ${dayNames[next.getDay()]} at 10am`;
    }
    const list = $('[data-hours-list]'); list.replaceChildren();
    dayNames.slice(1).concat(dayNames[0]).forEach(name => {
      const dayIndex = dayNames.indexOf(name);
      const row = document.createElement('li');
      if (dayIndex === day) row.classList.add('today');
      const dayLabel = document.createElement('span'); dayLabel.textContent = name;
      if (dayIndex === day) { const today = document.createElement('span'); today.className='today-tag'; today.textContent='Today'; dayLabel.append(today); }
      const hours = document.createElement('span'); hours.textContent = openDays.has(dayIndex) ? '10am – 6pm' : 'Closed';
      row.append(dayLabel,hours); list.append(row);
    });
  }

  function updateTimeOptions() {
    const selectedDate = dateInput.value;
    const today = localISODate();
    const now = new Date();
    [...timeSelect.options].slice(1).forEach(option => {
      const match = option.value.match(/^(\d{1,2}):(\d{2}) (am|pm)$/i);
      let minutes = Number(match[1])%12*60 + Number(match[2]);
      if (match[3].toLowerCase() === 'pm') minutes += 720;
      const passed = selectedDate === today && minutes <= now.getHours()*60 + now.getMinutes();
      option.disabled = passed;
      option.hidden = passed;
      if (passed && option.selected) timeSelect.value = '';
    });
  }

  function renderBookings() {
    const host = $('[data-bookings-list]'); host.replaceChildren();
    const bookings = readBookings().sort((a,b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    $('[data-booking-count]').textContent = String(bookings.length);
    if (!bookings.length) {
      const empty = document.createElement('p'); empty.className='empty-bookings'; empty.textContent='Your confirmed visits will appear here.'; host.append(empty); return;
    }
    bookings.forEach(booking => {
      const card = document.createElement('article'); card.className='booking-card';
      const title = document.createElement('h3'); title.textContent=booking.experience;
      const date = document.createElement('p'); date.textContent=`${parseDate(booking.date).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'})} · ${booking.time}`;
      const guest = document.createElement('p'); guest.textContent=`${booking.guests} ${Number(booking.guests) === 1 ? 'guest' : 'guests'} · ${booking.name}`;
      const price = document.createElement('span'); price.className='booking-price'; price.textContent=window.Citra.money(booking.total);
      const cancel = document.createElement('button'); cancel.type='button'; cancel.textContent='Cancel booking'; cancel.dataset.cancelBooking=booking.id;
      card.append(title,date,guest,price,cancel); host.append(card);
    });
  }

  function clearErrors() {
    $$('[data-error]').forEach(node => { node.textContent=''; });
    $$('.field-control').forEach(node => node.removeAttribute('aria-invalid'));
  }
  function setError(field, message) {
    const node = $(`[data-error="${field}"]`);
    const control = $(`[name="${field}"]`);
    if (node) node.textContent=message;
    if (control) control.setAttribute('aria-invalid','true');
  }

  function validate(data) {
    clearErrors();
    const errors = {};
    if (!/^[\p{L}][\p{L}\s.'-]{1,}$/u.test(data.name.trim())) errors.name='Name looks too short.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim())) errors.email='That email address doesn’t look right.';
    if (data.phone) {
      const digits=data.phone.replace(/\D/g,'');
      if (!/^[+\d\s().-]+$/.test(data.phone) || digits.length < 9 || digits.length > 15) errors.phone='Enter 9–15 digits, including your country code.';
    }
    if (!data.experience) errors.experience='Choose an experience.';
    const guests=Number(data.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > 6) errors.guests='Choose between 1 and 6 guests.';
    else if (data.experience === 'Pottery for two' && guests !== 2) errors.guests='Pottery sessions are for exactly 2 people.';
    if (!data.date) errors.date='Choose a date.';
    else {
      if (data.date < localISODate()) errors.date='Choose a date that is not in the past.';
      else if (!openDays.has(parseDate(data.date).getDay())) errors.date='The studio is closed Monday to Wednesday. Choose Thursday to Sunday.';
      else if (readBookings().some(booking => booking.date === data.date)) errors.date='That day already has a booking. Please choose another date.';
    }
    if (!data.time) errors.time='Please pick a time.';
    else if (data.date === localISODate()) {
      const match=data.time.match(/^(\d{1,2}):(\d{2}) (am|pm)$/i);
      let mins=Number(match[1])%12*60+Number(match[2]); if (match[3].toLowerCase()==='pm') mins+=720;
      const now=new Date(); if (mins <= now.getHours()*60+now.getMinutes()) errors.time='That time has already passed.';
    }
    Object.entries(errors).forEach(([field,message])=>setError(field,message));
    return errors;
  }

  $$('[data-experience]').forEach(card => card.addEventListener('click', () => {
    const value=card.dataset.experience;
    experienceSelect.value=value;
    if (value==='Pottery for two') guestInput.value='2';
    $$('[data-experience]').forEach(item=>item.setAttribute('aria-pressed',String(item===card)));
    updateTotal();
    $('#booking').scrollIntoView({behavior:'smooth',block:'start'});
  }));
  experienceSelect.addEventListener('change', () => {
    if (experienceSelect.value==='Pottery for two') guestInput.value='2';
    updateTotal(); clearErrors();
  });
  guestInput.addEventListener('input', updateTotal);
  dateInput.min=localISODate();
  dateInput.addEventListener('change', updateTimeOptions);
  const messageInput=$('[name="message"]');
  messageInput.addEventListener('input', () => { $('[data-message-count]').textContent=String(messageInput.value.length); });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data=Object.fromEntries(new FormData(form).entries());
    const errors=validate(data);
    if (Object.keys(errors).length) {
      const first=Object.keys(errors)[0]; $(`[name="${first}"]`)?.focus();
      window.Citra.toast('Please fix the highlighted fields.','error'); return;
    }
    const booking={ id:`booking-${Date.now()}`, name:data.name.trim(), email:data.email.trim(), phone:data.phone.trim(), experience:data.experience, guests:Number(data.guests), date:data.date, time:data.time, message:data.message.trim(), total:experiencePrice() };
    saveBookings([...readBookings(),booking]);
    form.reset(); guestInput.value='1'; $('[data-message-count]').textContent='0'; clearErrors();
    $$('[data-experience]').forEach(card=>card.setAttribute('aria-pressed','false'));
    updateTotal(); updateTimeOptions();
    window.Citra.toast(`See you on ${parseDate(booking.date).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}, ${booking.name.split(' ')[0]}!`);
  });

  document.addEventListener('click', event => {
    const cancel=event.target.closest('[data-cancel-booking]');
    if (cancel) { saveBookings(readBookings().filter(booking=>booking.id!==cancel.dataset.cancelBooking)); window.Citra.toast('Booking cancelled.'); }
    const question=event.target.closest('.faq-question');
    if (question) {
      const answer=question.closest('.faq-row').querySelector('.faq-answer');
      const expanded=question.getAttribute('aria-expanded')==='true';
      if (!expanded) $$('.faq-question').forEach(other=>{
        if (other===question) return;
        other.setAttribute('aria-expanded','false');
        other.closest('.faq-row').querySelector('.faq-answer').hidden=true;
        other.querySelector('.faq-icon').textContent='+';
      });
      question.setAttribute('aria-expanded',String(!expanded)); answer.hidden=expanded;
      question.querySelector('.faq-icon').textContent=expanded?'+':'×';
      updateFaqToggleLabel();
    }
    if (event.target.closest('[data-faq-toggle-all]')) {
      const allOpen=$$('.faq-question').every(button=>button.getAttribute('aria-expanded')==='true');
      $$('.faq-question').forEach(button=>{
        button.setAttribute('aria-expanded',String(!allOpen));
        button.closest('.faq-row').querySelector('.faq-answer').hidden=allOpen;
        button.querySelector('.faq-icon').textContent=allOpen?'+':'×';
      });
      updateFaqToggleLabel();
    }
  });
  function updateFaqToggleLabel() {
    const allOpen=$$('.faq-question').every(button=>button.getAttribute('aria-expanded')==='true');
    $('[data-faq-toggle-all]').textContent=allOpen?'Close all':'Open all';
  }
  window.addEventListener('storage', event => { if (event.key===BOOKING_KEY) renderBookings(); });
  updateLiveHours(); window.setInterval(updateLiveHours,60000);
  updateTimeOptions(); updateTotal(); renderBookings();
})();
