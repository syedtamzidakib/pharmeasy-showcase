// The demo's rules and saved data. Everything stays in this browser: nothing is sent anywhere.
const STORE = 'pharmeasy-demo-v2', LOW_STOCK = 5;
const DEMO = { name: 'Demo Customer', email: 'demo@pharmeasy.example' };
const NEXT = { Pending: ['Shipped', 'Cancelled'], Shipped: ['Delivered', 'Cancelled'], Delivered: [], Cancelled: [] };

const MEDS = ROWS.map(([id, brand, strength, generic, company, category, type, pack, price, rx, stock, expiry]) => ({
  id, brand, generic, company, category, type, pack, price, rx: !!rx, stock, expiry,
  name: `${brand} ${strength}`.trim(),
  strength: strength.replace(/(\d) (?=[a-zI])/g, '$1\u00a0').replaceAll(' +', '\u00a0+'), // keep numbers and units together
  maker: company.replace(/^The /, '').replace(/ (Pharma|Laborator|Healthcare Prod|Lifescience|Enterprise|Bangladesh|PLC|Ltd|Drug Lab).*$/, ''),
  form: shapeOf(type, pack),
  packed: /^(Strip|Pack)/.test(pack) ? pack : `${type}, ${pack}`,
}));
const MED = new Map(MEDS.map(m => [m.id, m]));

const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const niceDate = (iso, month = 'long') => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' });

/* ---- Saved state ---- */
function firstState() {
  const monthsAgo = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return isoDate(d); };
  const order = (id, months, status, lines) => ({
    id, status, email: DEMO.email, date: monthsAgo(months), name: DEMO.name, phone: '01700000000', address: 'House 1, Road 2, Dhanmondi, Dhaka',
    lines: lines.map(([med, quantity]) => ({ id: med, quantity, price: MED.get(med).price })),
  });
  return {
    stock: Object.fromEntries(MEDS.map(m => [m.id, m.stock])), hidden: [], cart: {}, accounts: [], user: null, nextOrder: 1005,
    orders: [
      order(1001, 2, 'Delivered', [[201, 3], [219, 2]]),
      order(1002, 1, 'Delivered', [[267, 2], [308, 1]]),
      order(1003, 0, 'Shipped', [[278, 1]]),
      order(1004, 0, 'Pending', [[204, 2], [215, 1]]),
    ],
  };
}
let memory = null; // used when the browser blocks storage
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && s.stock && s.cart && [s.hidden, s.orders, s.accounts].every(Array.isArray)) {
      for (const m of MEDS) s.stock[m.id] ??= m.stock;
      for (const id in s.cart) if (!MED.has(Number(id))) delete s.cart[id];
      return s;
    }
  } catch { /* blocked or damaged: start fresh */ }
  return memory ?? firstState();
}
function save(state) {
  memory = state;
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private browsing */ }
}
function change(edit) { const s = load(), result = edit(s); save(s); return result; }

/* ---- Shop rules ---- */
const total = lines => lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
const revenue = orders => orders.filter(o => o.status === 'Delivered').reduce((sum, o) => sum + total(o.lines), 0);
const stockOf = (s, id) => s.hidden.includes(id) ? 0 : s.stock[id];
const cartLines = s => Object.entries(s.cart).map(([id, quantity]) => ({ id: Number(id), quantity, price: MED.get(Number(id)).price }));
const cartIsFine = s => cartLines(s).every(l => l.quantity <= stockOf(s, l.id));

// Sets a cart quantity, never above the stock. Returns the quantity kept.
const setQuantity = (id, wanted) => change(s => {
  const n = Math.min(Math.max(0, Math.floor(wanted) || 0), stockOf(s, id));
  if (n) s.cart[id] = n; else delete s.cart[id];
  return n;
});
// Cancelling puts the stock back, once.
const setStatus = (id, status) => change(s => {
  const o = s.orders.find(x => x.id === id);
  if (!o || !NEXT[o.status].includes(status)) return false;
  if (status === 'Cancelled') o.lines.forEach(l => { s.stock[l.id] += l.quantity; });
  o.status = status;
  return true;
});
const placeOrder = details => change(s => {
  const lines = cartLines(s);
  if (!s.user || !lines.length || !cartIsFine(s)) return null;
  lines.forEach(l => { s.stock[l.id] -= l.quantity; });
  const id = s.nextOrder++;
  s.orders.push({ id, status: 'Pending', email: s.user.email, date: isoDate(new Date()), ...details, lines });
  s.cart = {};
  return id;
});
function checkDelivery({ name, phone, address }) {
  const errors = {};
  if (!name) errors.name = 'Enter the name of the person receiving the order.';
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) errors.phone = 'Enter a Bangladeshi mobile number, such as 01712345678.';
  if (address.length < 10) errors.address = 'Enter the full address: house, road, area and city.';
  return errors;
}

/* ---- Pretend accounts. Passwords are never saved, only a scrambled check value. ---- */
async function scramble(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 200000 }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Both return an error message, or '' when it worked.
async function signUp(name, email, password) {
  email = email.toLowerCase();
  if (!name || !email) return 'Please fill in every box.';
  if (password.length < 8) return 'Please choose a password with at least 8 characters.';
  const taken = () => email === DEMO.email || load().accounts.some(a => a.email === email);
  if (taken()) return 'An account with this email already exists.';
  const salt = crypto.randomUUID(), check = await scramble(password, salt);
  if (taken()) return 'An account with this email already exists.';
  change(s => { s.accounts.push({ name, email, salt, check }); s.user = { name, email }; });
  return '';
}
async function logIn(email, password) {
  const a = load().accounts.find(x => x.email === email.toLowerCase());
  if (!a || await scramble(password, a.salt) !== a.check) return 'Incorrect email or password.';
  change(s => { s.user = { name: a.name, email: a.email }; });
  return '';
}
const useDemoAccount = () => change(s => { s.user = { ...DEMO }; });
const logOut = () => change(s => { s.user = null; s.cart = {}; });

/* ---- Theme ---- */
function themeButton(button) {
  const root = document.documentElement;
  const draw = () => {
    const dark = root.dataset.theme === 'dark', name = dark ? 'Use light theme' : 'Use dark theme';
    button.setAttribute('aria-label', name); button.title = name;
    button.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/></svg>';
  };
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('pharmeasy-demo-theme', root.dataset.theme); } catch { /* private browsing */ }
    draw();
  });
  draw();
}
let toastTimer;
function toast(text, bad = false) {
  const box = document.getElementById('toast');
  box.textContent = text;
  box.className = bad ? 'on bad' : 'on';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = ''; }, 5000);
}
const badge = status => `<span class="badge ${status.toLowerCase()}">${status}</span>`;
