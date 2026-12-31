// PharmEasy demo. Runs only in the browser: no server, no accounts, nothing is sent anywhere.
const STORE = 'pharmeasy-demo-v1';
const LOW_STOCK = 5;
const NEXT = { Pending: ['Shipped', 'Cancelled'], Shipped: ['Delivered', 'Cancelled'], Delivered: [], Cancelled: [] };
const view = document.getElementById('view');
const esc = escapeText;
const taka = amount => '৳' + amount.toLocaleString('en-US');
const niceDate = (iso, options = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', options);
const isoDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const categories = [...new Set(MEDICINES.map(row => row[2]))].sort();
const catalogue = new Map(MEDICINES.map(([id, name, category, company, price, stock, expiry]) => [id, { id, name, category, company, price, stock, expiry }]));

/* ---- Saved state ---- */
function firstState() {
  const monthsAgo = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return isoDate(d); };
  const sample = (id, months, status, lines) => ({
    id, status, sample: true, date: monthsAgo(months), name: 'Sample customer', phone: '01700000000', address: 'Sample address, Dhaka',
    lines: lines.map(([medicine, quantity]) => ({ id: medicine, quantity, price: catalogue.get(medicine).price })),
  });
  return {
    stock: Object.fromEntries([...catalogue.values()].map(m => [m.id, m.stock])),
    hidden: [], cart: {}, nextOrder: 1005,
    orders: [
      sample(1001, 2, 'Delivered', [[2, 3], [129, 2]]),
      sample(1002, 1, 'Delivered', [[133, 2], [3, 1]]),
      sample(1003, 0, 'Shipped', [[126, 1]]),
      sample(1004, 0, 'Pending', [[147, 2]]),
    ],
  };
}

let memory = null; // used when the browser blocks storage
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && saved.stock && saved.cart && Array.isArray(saved.orders) && Array.isArray(saved.hidden)) return saved;
  } catch { /* blocked or damaged: start fresh */ }
  return memory ?? firstState();
}
function save(state) {
  memory = state;
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private browsing */ }
}

/* ---- Rules ---- */
const total = lines => lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
const stockOf = (state, id) => state.hidden.includes(id) ? 0 : state.stock[id];
const cartLines = state => Object.entries(state.cart).map(([id, quantity]) => ({ id: Number(id), quantity, price: catalogue.get(Number(id)).price }));
const cartIsFine = state => cartLines(state).every(line => line.quantity <= stockOf(state, line.id));
const revenue = orders => orders.filter(o => o.status === 'Delivered').reduce((sum, o) => sum + total(o.lines), 0);

function addToCart(id, quantity) {
  const state = load();
  const wanted = (state.cart[id] ?? 0) + quantity;
  const allowed = Math.min(wanted, stockOf(state, id));
  if (allowed < 1 || !(quantity > 0)) return toast('Sorry, that is not available.', true);
  state.cart[id] = allowed;
  save(state);
  toast(allowed < wanted ? `Only ${allowed} in stock, so your cart has ${allowed}.` : `${catalogue.get(id).name} is in your cart.`);
}

function setStatus(id, status) {
  const state = load();
  const order = state.orders.find(o => o.id === id);
  if (!order || !NEXT[order.status].includes(status)) return toast('That order can no longer be changed.', true);
  if (status === 'Cancelled') order.lines.forEach(line => { state.stock[line.id] += line.quantity; });
  order.status = status;
  save(state);
  toast(`Order ${id} is now ${status.toLowerCase()}.`);
}

function placeOrder(details) {
  const state = load();
  const lines = cartLines(state);
  if (!lines.length || !cartIsFine(state)) return null;
  const id = state.nextOrder++;
  lines.forEach(line => { state.stock[line.id] -= line.quantity; });
  state.orders.push({ id, status: 'Pending', date: isoDate(new Date()), ...details, lines });
  state.cart = {};
  save(state);
  return id;
}

function checkDetails({ name, phone, address }) {
  const errors = {};
  if (!name) errors.name = 'Enter a name.';
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) errors.phone = 'Enter a Bangladeshi mobile number, such as 01712345678.';
  if (address.length < 10) errors.address = 'Enter the full address (at least 10 letters).';
  return errors;
}

/* ---- Pages: each returns [title, html] ---- */
let sort = 'az';
const SORTS = {
  az: ['Name, A to Z', (a, b) => a.name.localeCompare(b.name)],
  za: ['Name, Z to A', (a, b) => b.name.localeCompare(a.name)],
  low: ['Price, low to high', (a, b) => a.price - b.price],
  high: ['Price, high to low', (a, b) => b.price - a.price],
};
const badge = status => `<span class="badge ${status.toLowerCase()}">${status}</span>`;

function card(state, m) {
  const stock = stockOf(state, m.id);
  return `<li class="card ${stock ? '' : 'gone'}">
    <a class="shelfspot" href="#/m/${m.id}" tabindex="-1" aria-hidden="true">${drawPack(m.name, m.category)}
      ${stock ? (stock <= LOW_STOCK ? `<span class="flag">Only ${stock} left</span>` : '') : '<span class="flag">Out of stock</span>'}</a>
    <h3><a href="#/m/${m.id}">${esc(m.name)}</a></h3>
    <p class="quiet">${esc(m.company)}<br>Expires ${niceDate(m.expiry, { month: 'short', year: 'numeric' })}</p>
    <div class="buyrow"><strong>${taka(m.price)}</strong>${stock ? `<button class="go" data-do="add" data-id="${m.id}" aria-label="Add to cart, ${esc(m.name)}">Add</button>` : '<span class="quiet">Not available</span>'}</div>
  </li>`;
}

function shopPage({ category = '', term = '' }) {
  const state = load();
  const words = term.toLowerCase();
  const found = [...catalogue.values()]
    .filter(m => !state.hidden.includes(m.id) && (!category || m.category === category) && (m.name + '\n' + m.company).toLowerCase().includes(words))
    .sort((a, b) => !state.stock[a.id] - !state.stock[b.id] || SORTS[sort][1](a, b));
  const home = !category && !term;
  const title = term ? `Results for “${term}”` : category || 'All medicines';
  const hero = home ? `<section class="hero"><div class="page">
      <div><h1>Find it on the shelf</h1><p>Search by medicine or company, or choose a category.</p></div>
      <div class="show">${drawPack('Diclofenac 50mg', 'Pain Relief')}${drawPack('Hydrocortisone Cream 1%', 'Skin Care')}${drawPack('Cough Syrup 100ml', 'Cough & Cold')}</div>
    </div></section>` : '';
  const H = home ? 'h2' : 'h1';
  return [title, `${hero}
    <section class="page cats"><h2>Categories</h2><ul>
      <li><a href="#/" ${home ? 'aria-current="page"' : ''}>All</a></li>
      ${categories.map(c => `<li><a href="#/c/${encodeURIComponent(c)}" ${c === category ? 'aria-current="page"' : ''}>${drawBadge(c)}${esc(c)}</a></li>`).join('')}
    </ul></section>
    <section class="shop"><div class="page">
      <div class="bar"><${H} class="big">${esc(title)}</${H}><span class="quiet">${found.length} ${found.length === 1 ? 'medicine' : 'medicines'}</span>
        <label>Sort by <select id="sort">${Object.entries(SORTS).map(([key, [text]]) => `<option value="${key}" ${key === sort ? 'selected' : ''}>${text}</option>`).join('')}</select></label></div>
      <ul class="grid">${found.map(m => card(state, m)).join('') || '<li class="empty">Nothing found. <a href="#/">Show all medicines</a></li>'}</ul>
    </div></section>`];
}

function medicinePage(id) {
  const state = load();
  const m = catalogue.get(id);
  if (!m || state.hidden.includes(id)) return missing('That medicine was not found.');
  const stock = state.stock[id];
  const others = [...catalogue.values()].filter(o => o.category === m.category && o.id !== id && stockOf(state, o.id)).slice(0, 4);
  return [m.name, `<section class="page one">
      <div class="stand">${drawPack(m.name, m.category)}</div>
      <div><a href="#/c/${encodeURIComponent(m.category)}">${esc(m.category)}</a><h1>${esc(m.name)}</h1><p class="price">${taka(m.price)}</p>
        ${stock ? `<form class="pick" data-form="add" data-id="${id}"><label>Quantity <input name="quantity" type="number" min="1" max="${stock}" value="1" required></label><button class="go">Add to cart</button></form>` : '<p class="error">Out of stock</p>'}
        <dl><dt>Company</dt><dd>${esc(m.company)}</dd><dt>Expires</dt><dd>${niceDate(m.expiry)}</dd><dt>In stock</dt><dd>${stock}</dd></dl>
        <p class="quiet">Ask a doctor or pharmacist before taking any medicine.</p></div>
    </section>
    ${others.length ? `<section class="shop"><div class="page"><h2 class="big">More in ${esc(m.category)}</h2><ul class="grid">${others.map(o => card(state, o)).join('')}</ul></div></section>` : ''}`];
}

const summary = (lines, action) => `<section class="sum"><h2>Summary</h2>
  ${lines.map(l => `<p><span>${esc(catalogue.get(l.id).name)} × ${l.quantity}</span><span>${taka(l.price * l.quantity)}</span></p>`).join('')}
  <p class="total"><span>Total</span><b>${taka(total(lines))}</b></p>${action}</section>`;

const needCart = title => [title, `<div class="page plain"><h1>${title}</h1><p>Your cart is empty. <a href="#/">Browse medicines</a></p></div>`];

function cartPage() {
  const state = load();
  const lines = cartLines(state);
  if (!lines.length) return needCart('Your cart');
  return ['Your cart', `<div class="page plain"><h1>Your cart</h1><div class="split"><ul class="lines">
    ${lines.map(l => {
      const m = catalogue.get(l.id), stock = stockOf(state, l.id);
      return `<li>${drawPack(m.name, m.category)}<div><h2>${esc(m.name)}</h2><p class="quiet">${taka(m.price)} each</p>
        ${l.quantity > stock ? `<p class="error">${stock ? `Only ${stock} left` : 'Not available now'}</p>` : ''}
        <button class="link" data-do="remove" data-id="${l.id}" aria-label="Remove ${esc(m.name)}">Remove</button></div>
        <div class="count" role="group" aria-label="Quantity of ${esc(m.name)}"><button data-do="less" data-id="${l.id}" aria-label="One less" ${l.quantity < 2 ? 'disabled' : ''}>−</button><output>${l.quantity}</output><button data-do="more" data-id="${l.id}" aria-label="One more" ${l.quantity >= stock ? 'disabled' : ''}>+</button></div>
        <strong>${taka(l.price * l.quantity)}</strong></li>`;
    }).join('')}</ul>
    ${summary(lines, cartIsFine(state) ? '<a class="go" href="#/checkout">Go to checkout</a>' : '<p class="fix">Fix the items marked in red first.</p>')}</div></div>`];
}

function checkoutPage(values = { name: 'Demo Customer', phone: '01712345678', address: 'House 1, Road 2, Dhanmondi, Dhaka' }, errors = {}) {
  const state = load();
  const lines = cartLines(state);
  if (!lines.length) return needCart('Checkout');
  if (!cartIsFine(state)) return cartPage();
  const field = (key, text, type) => `<label for="${key}">${text}</label><input id="${key}" name="${key}" type="${type}" maxlength="200" autocomplete="off" value="${esc(values[key])}" ${errors[key] ? `aria-invalid="true" aria-describedby="${key}-error"` : ''}>
    ${errors[key] ? `<p class="error" id="${key}-error">${errors[key]}</p>` : ''}`;
  return ['Checkout', `<div class="page plain"><h1>Checkout</h1><form data-form="order" class="split" novalidate><div class="fields">
      <p class="quiet">These details are made up for the demo. You don't need to enter your own.</p>
      ${field('name', 'Name', 'text')}${field('phone', 'Mobile number', 'tel')}${field('address', 'Address', 'text')}
      <h2>Payment</h2><p>Cash on delivery (pretend)</p><a href="#/cart">Back to cart</a></div>
    ${summary(lines, '<button class="go">Place demo order</button>')}</form></div>`];
}

const mine = state => state.orders.filter(o => !o.sample).reverse();

function ordersPage() {
  const orders = mine(load());
  return ['My orders', `<div class="page plain narrow"><h1>My orders</h1>${orders.length ? `<ul class="orders">${orders.map(o =>
    `<li><div><a href="#/o/${o.id}"><b>Order ${o.id}</b></a><p class="quiet">${niceDate(o.date)}</p></div>${badge(o.status)}<strong>${taka(total(o.lines))}</strong></li>`).join('')}</ul>`
    : '<p>You have not placed any orders yet. <a href="#/">Browse medicines</a></p>'}</div>`];
}

function orderPage(id) {
  const o = mine(load()).find(order => order.id === id);
  if (!o) return missing('That order was not found.');
  const steps = ['Pending', 'Shipped', 'Delivered'], at = steps.indexOf(o.status);
  return [`Order ${id}`, `<div class="page plain narrow"><a href="#/orders">My orders</a><h1>Order ${id}</h1><p class="quiet">Placed ${niceDate(o.date)}</p>
    ${at < 0 ? `<p>${badge(o.status)}</p>` : `<ol class="steps">${steps.map((s, i) => `<li ${i <= at ? 'class="on"' : ''} ${i === at ? 'aria-current="step"' : ''}>${s}</li>`).join('')}</ol>`}
    <ul class="lines short">${o.lines.map(l => { const m = catalogue.get(l.id); return `<li>${drawPack(m.name, m.category)}<div><h2>${esc(m.name)}</h2><p class="quiet">${l.quantity} × ${taka(l.price)}</p></div><strong>${taka(l.price * l.quantity)}</strong></li>`; }).join('')}</ul>
    <dl><dt>Total</dt><dd><b>${taka(total(o.lines))}</b></dd><dt>Payment</dt><dd>Cash on delivery (pretend)</dd><dt>Deliver to</dt><dd>${esc(o.name)}<br>${esc(o.phone)}<br>${esc(o.address)}</dd></dl>
    ${o.status === 'Pending' ? `<button class="plainbtn" data-do="status" data-id="${id}" data-to="Cancelled">Cancel order</button>` : ''}
    <p class="quiet">To move this order along, open <a href="#/admin">Admin</a>.</p></div>`];
}

function adminPage() {
  const state = load();
  const active = state.orders.filter(o => o.status !== 'Cancelled');
  const months = {};
  state.orders.filter(o => o.status === 'Delivered').forEach(o => { const key = o.date.slice(0, 7); months[key] = (months[key] ?? 0) + total(o.lines); });
  const top = Math.max(1, ...Object.values(months));
  const shown = [...catalogue.values()].filter(m => !state.hidden.includes(m.id));
  const tile = (name, value, note = '') => `<li><span>${name}</span><b>${value}</b><small>${note}</small></li>`;
  return ['Admin dashboard', `<div class="page plain"><h1>Admin dashboard</h1><p class="quiet">Open to everyone in this demo. In the real project, only admins can see it.</p>
    <ul class="tiles">${tile('Medicines', shown.length)}${tile('Orders', active.length, 'Without cancelled ones')}${tile('Revenue', taka(revenue(state.orders)), 'Delivered orders only')}${tile('Low stock', shown.filter(m => state.stock[m.id] <= LOW_STOCK).length, `${LOW_STOCK} or fewer left`)}</ul>
    <h2 class="big">Revenue by month</h2>
    <ul class="months">${Object.keys(months).sort().map(k => `<li><span>${niceDate(k + '-01', { month: 'short', year: 'numeric' })}</span><i style="width:${(months[k] / top * 100).toFixed(1)}%"></i><b>${taka(months[k])}</b></li>`).join('') || '<li>No delivered orders yet.</li>'}</ul>
    <h2 class="big">Orders</h2>
    <div class="scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Change to</th></tr></thead><tbody>
      ${[...state.orders].reverse().map(o => `<tr><td>${o.id}</td><td>${esc(o.name)}</td><td>${niceDate(o.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${taka(total(o.lines))}</td><td>${badge(o.status)}</td><td>${NEXT[o.status].map(to => `<button class="plainbtn" data-do="status" data-id="${o.id}" data-to="${to}" aria-label="Mark order ${o.id} ${to.toLowerCase()}">${to}</button>`).join(' ') || '<span class="quiet">Finished</span>'}</td></tr>`).join('')}</tbody></table></div>
    <h2 class="big">Stock</h2>
    <div class="scroll"><table><thead><tr><th>Medicine</th><th>Company</th><th>Price</th><th>Stock</th><th>Change</th></tr></thead><tbody>
      ${[...catalogue.values()].map(m => { const off = state.hidden.includes(m.id); return `<tr><td>${esc(m.name)}</td><td>${esc(m.company)}</td><td>${taka(m.price)}</td><td>${state.stock[m.id]}</td><td><button class="plainbtn" data-do="restock" data-id="${m.id}" aria-label="Add 10 ${esc(m.name)}">Add 10</button> <button class="plainbtn" data-do="hide" data-id="${m.id}" aria-label="${off ? 'Show' : 'Hide'} ${esc(m.name)}, ${esc(m.company)}">${off ? 'Show' : 'Hide'}</button></td></tr>`; }).join('')}</tbody></table></div>
    <button class="plainbtn" data-do="reset">Start the demo again</button></div>`];
}

const missing = text => ['Not found', `<div class="page plain"><h1>Not found</h1><p>${text} <a href="#/">Back to the shop</a></p></div>`];

/* ---- Showing pages ---- */
function route() {
  const [name = '', raw = ''] = location.hash.replace(/^#\//, '').split('/');
  let value = '';
  try { value = decodeURIComponent(raw); } catch { /* badly typed address */ }
  switch (name) {
    case '': case '#': return shopPage({});
    case 'c': return categories.includes(value) ? shopPage({ category: value }) : missing('That category was not found.');
    case 's': return shopPage({ term: value });
    case 'm': return medicinePage(Number(value));
    case 'cart': return cartPage();
    case 'checkout': return checkoutPage();
    case 'orders': return ordersPage();
    case 'o': return orderPage(Number(value));
    case 'admin': return adminPage();
    default: return missing('That page was not found.');
  }
}

function show([title, html]) {
  document.title = `${title} | PharmEasy demo`;
  view.innerHTML = html;
  document.getElementById('count').textContent = Object.values(load().cart).reduce((a, b) => a + b, 0);
}

// Draw the same page again after a change, keeping the keyboard position.
function refresh() {
  const { do: action, id, to } = document.activeElement?.dataset ?? {};
  const scrolls = [...view.querySelectorAll('.scroll')].map(el => el.scrollLeft);
  show(route());
  view.querySelectorAll('.scroll').forEach((el, i) => { el.scrollLeft = scrolls[i] ?? 0; });
  if (action) {
    const same = [...view.querySelectorAll('[data-do]')].find(el => el.dataset.do === action && el.dataset.id === id && el.dataset.to === to && !el.disabled);
    (same ?? view).focus({ preventScroll: true });
  }
}

let toastTimer;
function toast(text, bad = false) {
  const box = document.getElementById('toast');
  box.textContent = text;
  box.className = bad ? 'on bad' : 'on';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = ''; }, 5000);
}

/* ---- Clicks and forms ---- */
document.addEventListener('click', event => {
  const button = event.target.closest('[data-do]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const change = edit => { const state = load(); edit(state); save(state); };
  switch (button.dataset.do) {
    case 'theme': setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true); return;
    case 'add': addToCart(id, 1); break;
    case 'more': change(s => { if (s.cart[id] < stockOf(s, id)) s.cart[id]++; }); break;
    case 'less': change(s => { if (s.cart[id] > 1) s.cart[id]--; }); break;
    case 'remove': change(s => { delete s.cart[id]; }); break;
    case 'status': setStatus(id, button.dataset.to); break;
    case 'restock': change(s => { s.stock[id] += 10; }); break;
    case 'hide': change(s => { s.hidden = s.hidden.includes(id) ? s.hidden.filter(x => x !== id) : [...s.hidden, id]; }); break;
    case 'reset': if (!confirm('Clear your demo cart and orders?')) return; save(firstState()); toast('The demo is back to the start.'); break;
  }
  refresh();
});

document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'search') {
    const term = document.getElementById('term').value.trim();
    location.hash = term ? '#/s/' + encodeURIComponent(term) : '#/';
  } else if (form.dataset.form === 'add') {
    addToCart(Number(form.dataset.id), Math.floor(Number(form.elements.quantity.value)));
    refresh();
  } else if (form.dataset.form === 'order') {
    const values = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    values.phone = values.phone.replace(/[\s-]/g, '');
    const errors = checkDetails(values);
    if (Object.keys(errors).length) {
      show(checkoutPage(values, errors));
      view.querySelector('[aria-invalid]')?.focus();
      return;
    }
    const id = placeOrder(values);
    if (id) toast(`Demo order ${id} is placed.`);
    else toast('Something in your cart changed. Please check it.', true);
    location.hash = id ? `#/o/${id}` : '#/cart';
  }
});

document.addEventListener('change', event => {
  if (event.target.id !== 'sort') return;
  sort = event.target.value;
  refresh();
  document.getElementById('sort').focus({ preventScroll: true });
});

function setTheme(theme, remember) {
  document.documentElement.dataset.theme = theme;
  if (remember) { try { localStorage.setItem(STORE + '-theme', theme); } catch { /* private browsing */ } }
}

let savedTheme = null;
try { savedTheme = localStorage.getItem(STORE + '-theme'); } catch { /* private browsing */ }
setTheme(savedTheme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), false);
addEventListener('hashchange', () => { show(route()); scrollTo(0, 0); view.focus({ preventScroll: true }); });
addEventListener('storage', event => { if (event.key === STORE) refresh(); });
show(route());
