// The pretend admin page: revenue, orders and stock.
const main = document.getElementById('main');
let find = '';

function stockRows(s) {
  const q = find.toLowerCase();
  return MEDS.filter(m => `${m.name} ${m.company} ${m.category}`.toLowerCase().includes(q)).map(m => {
    const off = s.hidden.includes(m.id);
    return `<tr><td><b>${esc(m.name)}</b><br><small>${esc(m.maker)}</small></td><td>${m.category}</td><td>${taka(m.price)}</td><td>${s.stock[m.id]}${s.stock[m.id] <= LOW_STOCK ? ' <span class="badge pending">Low</span>' : ''}</td>
      <td><button class="small" data-do="restock" data-id="${m.id}" aria-label="Add 10 ${esc(m.name)}">Add 10</button> <button class="small" data-do="hide" data-id="${m.id}" aria-label="${off ? 'Show' : 'Hide'} ${esc(m.name)}">${off ? 'Show' : 'Hide'}</button></td></tr>`;
  }).join('') || '<tr><td colspan="5">No medicine found.</td></tr>';
}
// Best sellers, sales by category and medicines close to their expiry date. Sales count delivered orders only.
function reports(s) {
  const packs = {}, money = {};
  for (const l of s.orders.filter(o => o.status === 'Delivered').flatMap(o => o.lines)) {
    const m = MED.get(l.id);
    packs[m.name] = (packs[m.name] ?? 0) + l.quantity;
    money[m.category] = (money[m.category] ?? 0) + l.quantity * l.price;
  }
  const bars = (title, note, data, show, most = 99) => {
    const rows = Object.entries(data).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, most);
    return `<section><h2>${title}</h2><p>${rows.length ? note : 'No delivered orders yet.'}</p><ul>${rows.map(([name, n]) =>
      `<li><span>${esc(name)}</span><b>${show(n)}</b><i style="width:${(n / rows[0][1] * 100).toFixed(1)}%"></i></li>`).join('')}</ul></section>`;
  };
  const limit = new Date(); limit.setMonth(limit.getMonth() + 6);
  const today = isoDate(new Date()), shelf = MEDS.filter(m => stockOf(s, m.id) > 0).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const soon = shelf.filter(m => m.expiry <= isoDate(limit)), first = shelf[0];
  const expiring = soon.length
    ? `<p>Within 6 months, or already expired</p><ul>${soon.slice(0, 8).map(m => `<li><span>${esc(m.name)} <small>(${s.stock[m.id]} in stock)</small></span><b${m.expiry < today ? ' class="late">Expired ' : '>'}${niceDate(m.expiry, 'short')}</b></li>`).join('')}</ul>${soon.length > 8 ? `<p>And ${soon.length - 8} more.</p>` : ''}`
    : `<p>Nothing expires in the next 6 months.${first ? ` The first will be ${esc(first.name)}, on ${niceDate(first.expiry, 'short')}.` : ''}</p>`;
  return `<div class="reports">${bars('Best sellers', 'Packs sold in delivered orders', packs, n => n, 5)}${bars('Sales by category', 'Money from delivered orders', money, taka)}<section><h2>Expiring soon</h2>${expiring}</section></div>`;
}
function draw() {
  const s = load(), shown = MEDS.filter(m => !s.hidden.includes(m.id)), months = {};
  s.orders.filter(o => o.status === 'Delivered').forEach(o => { const k = o.date.slice(0, 7); months[k] = (months[k] ?? 0) + total(o.lines); });
  const top = Math.max(1, ...Object.values(months));
  const tile = (name, value, note, c) => `<li ${vars(c)}><span>${name}</span><b>${value}</b><small>${note}</small></li>`;
  main.innerHTML = `<div class="wrap admin"><h1>Admin</h1>
    <ul class="tiles">${tile('Medicines', shown.length, 'Shown in the shop', 'Cough & Cold')}${tile('Orders', s.orders.filter(o => o.status !== 'Cancelled').length, 'Without cancelled ones', 'Antibiotics')}${tile('Revenue', taka(revenue(s.orders)), 'Delivered orders only', 'Pain Relief')}${tile('Low stock', shown.filter(m => s.stock[m.id] <= LOW_STOCK).length, `${LOW_STOCK} or fewer left`, 'Cardiovascular')}</ul>
    <h2>Revenue by month</h2>
    <ul class="months">${Object.keys(months).sort().map(k => `<li><span>${new Date(k + '-01T12:00').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span><i style="width:${(months[k] / top * 100).toFixed(1)}%"></i><b>${taka(months[k])}</b></li>`).join('') || '<li>No delivered orders yet.</li>'}</ul>
    ${reports(s)}
    <h2>Orders</h2>
    <div class="scroll" tabindex="0" role="region" aria-label="Orders"><table><thead><tr><th>Order</th><th>Customer</th><th>Medicines</th><th>Total</th><th>Status</th><th>Change to</th></tr></thead><tbody>
      ${[...s.orders].reverse().map(o => `<tr><td><b>${o.id}</b><br><small>${niceDate(o.date, 'short')}</small></td><td>${esc(o.name)}<br><small>${esc(o.phone)}</small></td><td>${o.lines.map(l => `${esc(MED.get(l.id).name)} × ${l.quantity}`).join('<br>')}</td><td>${taka(total(o.lines))}</td><td>${badge(o.status)}</td>
        <td>${NEXT[o.status].map(to => `<button class="small" data-do="status" data-id="${o.id}" data-to="${to}" aria-label="Mark order ${o.id} ${to.toLowerCase()}">${to}</button>`).join(' ') || '<small>Finished</small>'}</td></tr>`).join('')}</tbody></table></div>
    <h2>Stock</h2>
    <label class="find">Find a medicine <input id="find" type="search" value="${esc(find)}" autocomplete="off"></label>
    <div class="scroll" tabindex="0" role="region" aria-label="Stock"><table><thead><tr><th>Medicine</th><th>Category</th><th>Price</th><th>Stock</th><th>Change</th></tr></thead><tbody id="stock">${stockRows(s)}</tbody></table></div>
    <p><button class="small" data-do="reset">Start the demo again</button></p></div>`;
}
main.addEventListener('input', e => { if (e.target.id === 'find') { find = e.target.value.trim(); document.getElementById('stock').innerHTML = stockRows(load()); } });
main.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  const id = Number(b.dataset.id), what = b.dataset.do;
  if (what === 'status') setStatus(id, b.dataset.to) ? toast(`Order ${id} is now ${b.dataset.to.toLowerCase()}.`) : toast('That order can no longer be changed.', true);
  if (what === 'restock') change(s => { s.stock[id] += 10; });
  if (what === 'hide') change(s => { s.hidden = s.hidden.includes(id) ? s.hidden.filter(x => x !== id) : [...s.hidden, id]; });
  if (what === 'reset') {
    if (!confirm('Clear all demo accounts, carts and orders in this browser?')) return;
    save(firstState()); toast('The demo is back to the start.');
  }
  const scrolls = [...main.querySelectorAll('.scroll')].map(x => x.scrollLeft);
  draw();
  main.querySelectorAll('.scroll').forEach((x, i) => { x.scrollLeft = scrolls[i]; });
  (main.querySelector(`[data-do="${what}"][data-id="${id}"]`) ?? main).focus({ preventScroll: true });
});
addEventListener('storage', e => { if (e.key === STORE) draw(); });
themeButton(document.getElementById('theme'));
draw();
