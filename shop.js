// The customer's pages.
const $ = selector => document.querySelector(selector);
const main = $('#main');
let sort = 'shelf', afterLogin = '';
const SORTS = {
  shelf: ['Shelf order', () => 0],
  name: ['Name, A to Z', (a, b) => a.name.localeCompare(b.name)],
  low: ['Price, low to high', (a, b) => a.price - b.price],
  high: ['Price, high to low', (a, b) => b.price - a.price],
};
const HOME_ORDER = ['Pain Relief', 'Gastrointestinal', 'Cough & Cold', 'Vitamins', 'Antibiotics', 'Skin Care', 'Respiratory', 'Cardiovascular', 'Anti-diabetic', 'Eye Care', 'Topical Medications', 'Hormonal Medications', 'Anticancer Drugs'];
const byBrand = name => MEDS.find(m => m.brand === name);
const link = c => `#/c/${encodeURIComponent(c)}`;

/* ---- Parts ---- */
function addButton(s, m) {
  const n = s.cart[m.id], left = stockOf(s, m.id);
  if (!left) return '<span class="add none">Sold out</span>';
  return `<button class="add${n ? ' in' : ''}" data-add="${m.id}" aria-label="${n ? `Add one more ${esc(m.name)}, ${n} in cart` : `Add ${esc(m.name)} to cart`}">${n ? n + ' in cart' : 'Add'}</button>`;
}
function labels(s, m) {
  const left = stockOf(s, m.id);
  return (m.rx ? '<span class="rx">Prescription</span>' : '') + (left && left <= LOW_STOCK ? `<span class="few">Only ${left} left</span>` : '');
}
const card = (s, m) => `<li class="item${stockOf(s, m.id) ? '' : ' gone'}" ${vars(m.category)}>
  <div class="pic">${pack(m)}${labels(s, m)}</div>
  <h3><a href="#/m/${m.id}">${esc(m.brand)} ${esc(m.strength)}</a></h3>
  <p class="gen">${esc(m.generic)}</p><p>${esc(m.maker)}</p><p>${esc(m.packed)}</p>
  <div class="buy"><div class="pill"><b>${taka(m.price)}</b>${addButton(s, m)}</div></div></li>`;
const grid = (s, list) => `<ul class="grid">${list.map(m => card(s, m)).join('')}</ul>`;
const cats = now => `<nav class="cats wrap" aria-label="Categories"><ul>
  <li><a class="cat" style="--c:#32e256;--on:#00294a" href="#/all" ${now === 'all' ? 'aria-current="page"' : ''}><span><svg viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor"><path d="M3 20a9 9 0 0 1 9-9h7v18h-7a9 9 0 0 1-9-9Z"/><path d="M22 11h6a9 9 0 0 1 0 18h-6Z" opacity=".5"/></g></svg></span><span>All medicines</span></a></li>
  ${Object.keys(CATS).map(c => `<li><a class="cat" ${vars(c)} href="${link(c)}" ${now === c ? 'aria-current="page"' : ''}><span>${sign(c)}</span><span>${c}</span></a></li>`).join('')}</ul></nav>`;
const plain = (title, text, to = '#/', go = 'Back to medicines') => [title, `<div class="wrap plain"><h1>${title}</h1><p>${text}</p><a class="big" href="${to}">${go}</a></div>`];
const summary = (title, lines, action) => `<section class="sum"><h2>${title}</h2>
  ${lines.map(l => `<div><span>${esc(MED.get(l.id).name)} × ${l.quantity}</span><span>${taka(l.price * l.quantity)}</span></div>`).join('')}
  <div class="total"><span>To pay</span><span>${taka(total(lines))}</span></div>${action}<p>Nothing is charged and nothing is sent.</p></section>`;

/* ---- Pages: each returns [title, html] ---- */
function home(s) {
  const shelves = HOME_ORDER.map(c => {
    const all = MEDS.filter(m => m.category === c && !s.hidden.includes(m.id));
    return `<section class="shelf wrap" ${vars(c)}><a class="lead" href="${link(c)}">${sign(c)}<h2>${c.replace('Gastrointestinal', 'Gastro&shy;intestinal').replace('Cardiovascular', 'Cardio&shy;vascular')}</h2><span>See all ${all.length}</span></a>${grid(s, all.slice(0, 5))}</section>`;
  });
  return ['Home', `<section class="hero"><div class="wrap">
    <div class="hero-text"><h1>Find your medicine the <span class="easy"><i>ea</i><i>sy</i></span> way</h1>
      <p>Search by brand, generic name or company, or pick a category.</p>
      <p class="try">Try ${['Napa', 'Seclo', 'Fexo', 'Monas'].map(t => `<a href="#/s/${t}">${t}</a>`).join('')}</p></div>
    <div class="track" aria-hidden="true"><div class="cap"></div><div class="stage">${['Napa', 'Adovas', 'Seclo', 'Viodin'].map(n => pack(byBrand(n))).join('')}</div></div>
  </div></section>${cats('')}${shelves.slice(0, 3).join('')}
  <section class="info"><div class="wrap"><h2>What does the Prescription label mean?</h2><p>Medicines marked <mark>Prescription</mark> should only be used when a doctor tells you to. The labels in this demo are a rough guide, not medical advice.</p></div></section>
  ${shelves.slice(3).join('')}`];
}
function results(s, title, found, now) {
  const list = found.filter(m => !s.hidden.includes(m.id)).sort((a, b) => !stockOf(s, a.id) - !stockOf(s, b.id) || SORTS[sort][1](a, b));
  return [title, `${cats(now)}<section class="results wrap"><div><h1>${esc(title)}</h1><p role="status">${list.length} ${list.length === 1 ? 'medicine' : 'medicines'}</p>
      <label class="sort">Sort by <select id="sort">${Object.entries(SORTS).map(([k, [text]]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${text}</option>`).join('')}</select></label></div>
    ${list.length ? grid(s, list) : '<p>Nothing matches. Check the spelling, or try the generic name, like Paracetamol.</p><p><a class="back" href="#/">See all medicines</a></p>'}</section>`];
}
// "Strip of 10 tablets" at 60 is [6, 'tablet']. Packs differ in size, so prices are compared for one tablet or ml.
function unitPrice(m) {
  const [, count, unit] = m.pack.match(/(\d+) (tablet|capsule|ml|g|metered dose|metered spray)s?\b/) ?? [];
  return unit ? [m.price / count, unit.replace('metered ', '')] : [NaN, ''];
}
// The cheapest one with the same generic, strength and type. Tiny differences are only rounding.
function cheaper(s, m, others) {
  const [now, unit] = unitPrice(m);
  const best = others.filter(x => m.strength && x.generic === m.generic && x.strength === m.strength && x.type === m.type
    && stockOf(s, x.id) && unitPrice(x)[1] === unit && unitPrice(x)[0] < now * .98).sort((a, b) => unitPrice(a)[0] - unitPrice(b)[0])[0];
  return best ? `<div class="cheaper"><h2>Cheaper option</h2><p><a href="#/m/${best.id}">${esc(best.name)}</a> is ${taka(unitPrice(best)[0])} per ${unit}, not ${taka(now)}. It has the same generic, strength and type. Ask your doctor or pharmacist before you change brand.</p></div>` : '';
}
function medicine(s, m) {
  if (!m || s.hidden.includes(m.id)) return plain('Not found', 'That medicine is not in the shop.');
  const others = MEDS.filter(x => x !== m && !s.hidden.includes(x.id));
  const same = others.filter(x => x.generic === m.generic).slice(0, 4), near = others.filter(x => x.category === m.category && !same.includes(x)).slice(0, 6 - same.length);
  const facts = [['Company', m.company], ['Type', m.type], ['Pack', m.pack], ['Expires', niceDate(m.expiry)], ['In stock', s.stock[m.id]], ['Prescription', m.rx ? 'Needed' : 'Not needed']];
  return [m.name, `<div class="wrap" ${vars(m.category)}><div class="med"><div class="show${stockOf(s, m.id) ? '' : ' gone'}">${pack(m, true)}${m.rx ? '<span class="rx">Prescription</span>' : ''}</div>
    <div class="facts"><nav class="crumb" aria-label="You are here"><a href="#/">Home</a><span aria-hidden="true">/</span><a href="${link(m.category)}">${m.category}</a></nav>
      <h1>${esc(m.brand)} <small>${esc(m.strength)}</small></h1><p>${esc(m.generic)}</p>
      <div class="order"><div class="pill"><b>${taka(m.price)}</b>${addButton(s, m)}</div><a class="back" href="#/cart">Go to cart</a></div>
      ${cheaper(s, m, others)}
      <dl>${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
      <p class="warn">Ask a doctor or pharmacist before you take any medicine.</p></div></div></div>
    ${same.length && near.length
      ? `<div class="more results wrap pair" style="--n:${same.length}"><section><h2>Same generic</h2>${grid(s, same)}</section><section><h2>More in ${m.category}</h2>${grid(s, near)}</section></div>`
      : `<section class="more results wrap"><h2>More in ${m.category}</h2>${grid(s, near.concat(same))}</section>`}`];
}
function basket(s) {
  const lines = cartLines(s);
  if (!lines.length) return plain('Your cart is empty', 'Add a medicine and it will show up here.', '#/', 'Find medicines');
  const need = lines.filter(l => MED.get(l.id).rx).length;
  return ['Your cart', `<div class="wrap basket"><section><h1>Your cart</h1><ul>${lines.map(l => {
    const m = MED.get(l.id), left = stockOf(s, l.id);
    return `<li class="line" ${vars(m.category)}><div class="pic">${pack(m)}</div>
      <div><h2><a href="#/m/${m.id}">${esc(m.brand)} ${esc(m.strength)}</a></h2><p>${esc(m.generic)}<br>${esc(m.packed)}</p>${m.rx ? '<p class="need">Prescription needed</p>' : ''}
        ${l.quantity > left ? `<p class="oops">${left ? `Only ${left} left.` : 'No longer available. Please remove it.'}</p>` : ''}<button class="text" data-remove="${m.id}" aria-label="Remove ${esc(m.name)}">Remove</button></div>
      <div class="step"><button data-step="-1" data-id="${m.id}" aria-label="One less ${esc(m.name)}" ${l.quantity < 2 ? 'disabled' : ''}>&minus;</button><output>${l.quantity}</output><button data-step="1" data-id="${m.id}" aria-label="One more ${esc(m.name)}" ${l.quantity >= left ? 'disabled' : ''}>+</button></div><b>${taka(l.price * l.quantity)}</b></li>`;
  }).join('')}</ul><a class="back" href="#/">Add more medicines</a></section>
    ${summary('Total', lines, (need ? `<p>${need} ${need === 1 ? 'medicine needs' : 'medicines need'} a prescription.</p>` : '') + (cartIsFine(s) ? '<a class="big" href="#/checkout">Go to checkout</a>' : '<p><b>Please fix the marked items first.</b></p>'))}</div>`];
}
function checkout(s, values, errors = {}) {
  const lines = cartLines(s);
  if (!lines.length || !cartIsFine(s)) return basket(s);
  values ??= { name: s.user.name, phone: '01712345678', address: 'House 1, Road 2, Dhanmondi, Dhaka' };
  const field = (key, text, type) => `<label for="${key}">${text}</label><input id="${key}" name="${key}" type="${type}" maxlength="200" autocomplete="off" value="${esc(values[key])}" ${errors[key] ? `aria-invalid="true" aria-describedby="${key}-error"` : ''}>${errors[key] ? `<p class="oops" id="${key}-error">${errors[key]}</p>` : ''}`;
  return ['Checkout', `<form class="wrap basket" data-form="order" novalidate><section class="forms wideform"><h1>Checkout</h1>
      <p class="safe">These details are made up for the demo. Please don’t type your real address.</p>
      ${field('name', 'Name', 'text')}${field('phone', 'Mobile number', 'tel')}${field('address', 'Address', 'text')}
      <p class="safe">Payment: cash on delivery (pretend)</p><a class="back" href="#/cart">Back to cart</a></section>
    ${summary('Your order', lines, '<button class="big">Place pretend order</button>')}</form>`];
}
const mine = s => s.orders.filter(o => o.email === s.user.email).sort((a, b) => b.id - a.id);
function orders(s) {
  const list = mine(s);
  if (!list.length) return plain('My orders', 'You have not placed any orders yet.', '#/', 'Find medicines');
  return ['My orders', `<div class="wrap page"><h1>My orders</h1><ul class="orders">${list.map(o => `<li><div><h2><a href="#/o/${o.id}">Order ${o.id}</a></h2><p>${niceDate(o.date)}<br>${o.lines.map(l => `${esc(MED.get(l.id).name)} × ${l.quantity}`).join(', ')}</p></div>${badge(o.status)}<b>${taka(total(o.lines))}</b></li>`).join('')}</ul></div>`];
}
function order(s, id) {
  const o = mine(s).find(x => x.id === id);
  if (!o) return plain('Not found', 'That order was not found.', '#/orders', 'My orders');
  const steps = ['Pending', 'Shipped', 'Delivered'], at = steps.indexOf(o.status);
  return [`Order ${id}`, `<div class="wrap page"><a class="back" href="#/orders">My orders</a><h1>Order ${id}</h1><p>Placed ${niceDate(o.date)}</p>
    ${at < 0 ? `<p class="state">${badge(o.status)}</p>` : `<ol class="steps">${steps.map((t, i) => `<li ${i <= at ? 'class="on"' : ''} ${i === at ? 'aria-current="step"' : ''}>${t}</li>`).join('')}</ol>`}
    <ul>${o.lines.map(l => { const m = MED.get(l.id); return `<li class="line" ${vars(m.category)}><div class="pic">${pack(m)}</div><div><h2><a href="#/m/${m.id}">${esc(m.brand)} ${esc(m.strength)}</a></h2><p>${esc(m.packed)}</p></div><span>${l.quantity} × ${taka(l.price)}</span><b>${taka(l.price * l.quantity)}</b></li>`; }).join('')}</ul>
    <div class="facts"><dl><div><dt>Total</dt><dd>${taka(total(o.lines))}</dd></div><div><dt>Payment</dt><dd>Cash on delivery (pretend)</dd></div><div><dt>Deliver to</dt><dd>${esc(o.name)}<br>${esc(o.phone)}<br>${esc(o.address)}</dd></div></dl></div>
    ${o.status === 'Pending' ? `<button class="small" data-cancel="${id}">Cancel order</button>` : ''}</div>`];
}
function login(s, signup) {
  if (s.user) return plain('You are logged in', `You are using the account of ${esc(s.user.name)}.`);
  const field = (id, text, type, more = '') => `<label for="${id}">${text}</label><input id="${id}" name="${id}" type="${type}" maxlength="100" required ${more}>`;
  return [signup ? 'Sign up' : 'Log in', `<div class="wrap enter"><section class="try-demo"><h2>Just looking around?</h2><p>Use the demo account. You can shop as Demo Customer without typing anything.</p><button class="big" data-demo>Use the demo account</button></section>
    <section class="forms"><h1>${signup ? 'Sign up' : 'Log in'}</h1>
      <nav class="switch" aria-label="Log in or sign up"><a href="#/login" ${signup ? '' : 'aria-current="page"'}>Log in</a><a href="#/signup" ${signup ? 'aria-current="page"' : ''}>Sign up</a></nav>
      <p class="safe" id="safe">This is a demo. Please don’t use a real password. Accounts stay only in this browser.</p>
      <form data-form="${signup ? 'signup' : 'login'}" aria-describedby="safe">${signup ? field('name', 'Name', 'text', 'autocomplete="off"') : ''}${field('email', 'Email', 'email', 'autocomplete="off"')}${field('password', signup ? 'Password (8 or more characters)' : 'Password', 'password', `autocomplete="${signup ? 'new-password' : 'off'}"`)}
        <button class="big">${signup ? 'Sign up' : 'Log in'}</button><p id="told" class="oops" role="alert"></p></form></section></div>`];
}

/* ---- Showing pages ---- */
function route() {
  const s = load(), [, view = '', raw = ''] = location.hash.split('/');
  let arg = '';
  try { arg = decodeURIComponent(raw); } catch { /* badly typed address */ }
  if (['checkout', 'orders', 'o'].includes(view) && !s.user) { afterLogin = location.hash; return login(s, false); }
  switch (view) {
    case '': return home(s);
    case 'all': return results(s, 'All medicines', [...MEDS], 'all');
    case 'c': return CATS[arg] ? results(s, arg, MEDS.filter(m => m.category === arg), arg) : plain('Not found', 'That category does not exist.');
    case 's': {
      const words = arg.trim().toLowerCase().split(/\s+/);
      return results(s, `Results for “${arg.trim()}”`, MEDS.filter(m => { const text = `${m.name} ${m.generic} ${m.company} ${m.category} ${m.type}`.toLowerCase(); return words.every(w => text.includes(w)); }), '');
    }
    case 'm': return medicine(s, MED.get(Number(arg)));
    case 'cart': return basket(s);
    case 'checkout': return checkout(s);
    case 'orders': return orders(s);
    case 'o': return order(s, Number(arg));
    case 'login': return login(s, false);
    case 'signup': return login(s, true);
    default: return plain('Not found', 'That page does not exist.');
  }
}
function header() {
  const s = load();
  $('#who').hidden = !s.user; $('#login').hidden = !!s.user;
  $('#username').textContent = s.user?.name ?? '';
  $('#count').textContent = Object.values(s.cart).reduce((a, b) => a + b, 0);
}
function show([title, html]) {
  document.title = `${title} | PharmEasy demo`;
  main.innerHTML = html;
  header();
}
function open(hash) { if (location.hash === hash) draw(true); else location.hash = hash; }
function draw(move) {
  if (!location.hash.startsWith('#/s/')) $('#q').value = '';
  else if (document.activeElement !== $('#q')) { try { $('#q').value = decodeURIComponent(location.hash.slice(4)); } catch { /* badly typed address */ } }
  show(route());
  if (move) { scrollTo(0, 0); if (document.activeElement !== $('#q')) main.focus({ preventScroll: true }); }
}

/* ---- Clicks and forms ---- */
addEventListener('hashchange', () => draw(true));
addEventListener('storage', e => { if (e.key === STORE && !main.querySelector('[data-form]')) draw(false); });
$('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
$('#q').addEventListener('input', e => { history.replaceState(null, '', e.target.value.trim() ? '#/s/' + encodeURIComponent(e.target.value) : '#/'); draw(false); scrollTo(0, 0); });
$('.search').addEventListener('submit', e => { e.preventDefault(); const v = $('#q').value.trim(); if (v) { $('#q').blur(); open('#/s/' + encodeURIComponent(v)); } else $('#q').focus(); });
$('#logout').addEventListener('click', () => { logOut(); toast('You are logged out.'); open('#/'); });
main.addEventListener('change', e => { if (e.target.id === 'sort') { sort = e.target.value; draw(false); $('#sort').focus({ preventScroll: true }); } });
main.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.add) {
    const m = MED.get(Number(d.add)), had = load().cart[m.id] ?? 0, now = setQuantity(m.id, had + 1);
    toast(now > had ? `${m.name}: ${now} in your cart.` : `Only ${now} in stock.`, now === had);
    b.outerHTML = addButton(load(), m); header();
    $(`[data-add="${m.id}"]`)?.focus({ preventScroll: true });
  } else if (d.step) {
    setQuantity(Number(d.id), load().cart[d.id] + Number(d.step)); draw(false);
    ($(`[data-step="${d.step}"][data-id="${d.id}"]:not(:disabled)`) ?? $(`[data-step][data-id="${d.id}"]:not(:disabled)`) ?? main).focus({ preventScroll: true });
  } else if (d.remove) {
    setQuantity(Number(d.remove), 0); draw(false); main.focus({ preventScroll: true });
    toast(`${MED.get(Number(d.remove)).name} was removed.`);
  } else if ('demo' in d) { useDemoAccount(); welcome(); }
  else if (d.cancel) {
    if (!confirm('Cancel this order?')) return;
    setStatus(Number(d.cancel), 'Cancelled') ? toast(`Order ${d.cancel} was cancelled.`) : toast('This order can no longer be cancelled.', true);
    draw(false); main.focus({ preventScroll: true });
  }
});
function welcome() {
  toast(`Welcome, ${load().user.name}.`);
  const next = afterLogin || '#/';
  afterLogin = '';
  open(next);
}
main.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, v = Object.fromEntries(new FormData(form));
  if (form.dataset.form === 'order') {
    const details = { name: v.name.trim(), phone: v.phone.replace(/[\s-]/g, ''), address: v.address.trim() }, errors = checkDelivery(details);
    if (Object.keys(errors).length) { show(checkout(load(), details, errors)); $('[aria-invalid]')?.focus(); return; }
    const id = placeOrder(details);
    if (id) toast(`Pretend order ${id} is placed.`); else toast('Something in your cart changed. Please check it.', true);
    open(id ? `#/o/${id}` : '#/cart');
    return;
  }
  const button = form.querySelector('button');
  button.disabled = true;
  let problem;
  try { problem = form.dataset.form === 'signup' ? await signUp(v.name.trim(), v.email.trim(), v.password) : await logIn(v.email.trim(), v.password); }
  catch { problem = 'This browser cannot make demo accounts here. Please use the demo account.'; }
  button.disabled = false;
  if (!problem) return welcome();
  form.elements.password.value = '';
  form.querySelector('#told').textContent = problem;
});

try { localStorage.removeItem('pharmeasy-demo-v1'); localStorage.removeItem('pharmeasy-demo-v1-theme'); } catch { /* private browsing */ }
themeButton($('#theme'));
draw(false);
// Pack names are measured to fit, so draw once more when the font has arrived.
document.fonts.load('800 20px Gabarito').then(() => { if (scrollY < 50 && document.activeElement === document.body && !main.querySelector('[data-form]')) draw(false); });
