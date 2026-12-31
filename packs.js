// Category signs and colours, and medicine packs drawn as SVG. These are our own drawings, not real packaging.
// The picture to draw: strip, caps, box, syrup, lotion, tube, drops, inhaler or vial.
const SHAPES = { Cream: 'tube', Gel: 'tube', Ointment: 'tube', Syrup: 'syrup', Suspension: 'syrup', 'Oral solution': 'syrup', Lotion: 'lotion', Shampoo: 'lotion', Solution: 'lotion', 'Eye drops': 'drops', 'Nasal drops': 'drops', 'Nasal spray': 'drops', Inhaler: 'inhaler', Injection: 'vial', Capsule: 'caps' };
const shapeOf = (type, pack) => /^Pack/.test(pack) ? 'box' : SHAPES[type] || 'strip';

/* ---------- Categories: colour, text colour on it, sign (40 x 40, drawn in currentColor) ---------- */
const line = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const CATS = {
  'Anti-diabetic':        ['#1769e0', '#fff', '<path d="M20 3C27 13 32 19 32 26a12 12 0 0 1-24 0C8 19 13 13 20 3Z" fill="currentColor"/>'],
  'Antibiotics':          ['#007a6e', '#fff', '<g fill="currentColor"><rect x="2" y="12" width="25" height="12" rx="6" transform="rotate(-40 14 18)"/><rect x="16" y="22" width="22" height="11" rx="5.5" transform="rotate(25 27 27)"/><circle cx="31" cy="9" r="4.5"/><circle cx="9" cy="33" r="4"/></g>'],
  'Anticancer Drugs':     ['#a3297f', '#fff', line('M11 36 25 14C29 7 26 4 20 4S11 7 15 14L29 36')],
  'Cardiovascular':       ['#d31d38', '#fff', '<path d="M20 36C4 25 2 17 4 11 7 4 16 4 20 11 24 4 33 4 36 11 38 17 36 25 20 36Z" fill="currentColor"/>'],
  'Cough & Cold':         ['#00487e', '#fff', line('M3 12C9 5 14 5 20 12S31 19 37 12M3 27C9 20 14 20 20 27S31 34 37 27')],
  'Eye Care':             ['#35cfc6', '#00294a', '<path d="M1 20C10 6 30 6 39 20 30 34 10 34 1 20Zm19-8a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" fill="currentColor" fill-rule="evenodd"/><circle cx="20" cy="20" r="4" fill="currentColor"/>'],
  'Gastrointestinal':     ['#ff7a96', '#00294a', '<path d="M16 2h7v9c2-4 13-4 13 7 0 13-10 19-19 19-7 0-9-3-13-3v-8c5 0 6 2 9 1 5-2 3-9 3-25Z" fill="currentColor"/>'],
  'Hormonal Medications': ['#6b3fc4', '#fff', line('M12 27 20 13 29 26Z') + '<g fill="currentColor"><circle cx="20" cy="10" r="7"/><circle cx="9" cy="30" r="7"/><circle cx="31" cy="29" r="7"/></g>'],
  'Pain Relief':          ['#ffc71f', '#00294a', '<path d="M24 1 7 23h11l-3 16 18-23H21Z" fill="currentColor"/>'],
  'Respiratory':          ['#7cc4ff', '#00294a', line('M3 14H23a6 6 0 1 0-6-6M3 22H31a6 6 0 1 1-6 6M3 30H16')],
  'Skin Care':            ['#ffa785', '#00294a', '<path d="M4 36C2 14 14 4 36 4 37 26 26 37 4 36Z" fill="currentColor"/>'],
  'Topical Medications':  ['#b0461a', '#fff', '<path d="M6 3H34L29 28H11ZM14 31H26V38H14Z" fill="currentColor"/>'],
  'Vitamins':             ['#ff8a1f', '#00294a', '<circle cx="20" cy="20" r="9" fill="currentColor"/>' + line('M20 3v2M20 35v2M3 20h2M35 20h2M8 8l1.4 1.4M30.6 30.6 32 32M32 8l-1.4 1.4M9.4 30.6 8 32')],
};
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sign = c => `<svg viewBox="0 0 40 40" aria-hidden="true">${CATS[c][2]}</svg>`;
const vars = c => `style="--c:${CATS[c][0]};--on:${CATS[c][1]}"`;
const taka = n => '৳' + n.toLocaleString('en-US', { minimumFractionDigits: Math.round(n * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 });

/* ---------- Pack pictures. Our own shapes, all on a 200 x 200 square. ---------- */
const pen = document.createElement('canvas').getContext('2d');
function fit(text, width, max) {
  pen.font = '800 100px Gabarito, "Hind Siliguri", sans-serif';
  return Math.min(max, width / (pen.measureText(text).width / 100) * .97);
}
// Brand (split in two lines if that prints larger), strength, and on large pictures the generic name.
function label(m, x, y, w, h, color, big, mid) {
  const words = m.brand.split(' ');
  let lines = [m.brand], size = fit(m.brand, w, h * .52);
  if (words.length > 1 && h > 50 && words.every(t => t.length > 2)) {
    const two = Math.min(...words.map(t => fit(t, w, h * .72 / words.length)));
    if (two > size) { lines = words; size = two; }
  }
  const small = Math.min(fit(m.strength, w, size * .56), 14), at = mid ? x + w / 2 : x;
  const t = (s, yy, z, wt) => `<text x="${at}" y="${yy.toFixed(1)}" font-size="${z.toFixed(1)}" font-weight="${wt}" ${mid ? 'text-anchor="middle"' : ''}>${esc(s)}</text>`;
  let yy = y;
  const out = lines.map(s => t(s, yy += size * .92, size, 800)).join('');
  return `<g fill="${color}" font-family="Gabarito, 'Hind Siliguri', sans-serif">${out}${t(m.strength, yy += small * 1.25, small, 600)}${big ? t(m.generic, yy + 9, fit(m.generic, w, 6.5), 600) : ''}</g>`;
}
// Four ways to print a pack, so one category does not repeat the same box.
function face(m, x, y, w, h, lh, big, v) {
  const [c, on, art] = CATS[m.category], N = '#00294a', pad = w * .08, s = Math.min(w * .7, h * .7);
  const print = [
    [N, `<rect width="${w}" height="${h}" fill="#fff"/><rect y="${h * .74}" width="${w}" height="${h}" fill="${c}"/><path d="M${w} ${h * .3}V${h}H${w - h * .5}A${h * .5} ${h * .7} 0 0 0 ${w} ${h * .3}Z" fill="${c}"/>`],
    [on, `<rect width="${w}" height="${h}" fill="${c}"/><svg x="${w - s * .86}" y="${h > w ? h - s * 1.08 : h * .4}" width="${s}" height="${s}" viewBox="0 0 40 40" color="${on}" opacity=".24">${art}</svg>`],
    ['#fff', `<rect width="${w}" height="${h}" fill="${N}"/><circle cx="${w}" cy="${h}" r="${Math.min(w, h) * .47}" fill="${c}"/><circle cx="${w}" cy="${h}" r="${Math.min(w, h) * .22}" fill="#fff"/>`],
    [N, `<rect width="${w}" height="${h}" fill="#fff"/><rect width="${w}" height="${h * .09}" fill="${c}"/><rect x="${w * .46}" y="${h * .67}" width="${w}" height="${h * .3}" rx="${h * .15}" fill="${c}"/><rect x="${w * .2}" y="${h * .67}" width="${w * .5}" height="${h * .3}" rx="${h * .15}" fill="${N}"/><rect x="${w * .46}" y="${h * .67}" width="${w * .27}" height="${h * .3}" fill="${c}"/>`],
  ][v];
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}">${print[1]}</svg>` + label(m, x + pad, y + h * (v === 3 ? .11 : .08), w - pad * 2, lh, print[0], big);
}
function carton(m, x, y, w, h, lh, big, v) {
  const c = CATS[m.category][0], dark = v === 2 ? '#00294a' : c, a = x + w, b = y + h;
  return `<path d="M${x} ${y}l14-9H${a + 14}L${a} ${y}Z" fill="${v === 2 ? '#1c4d75' : '#fff'}"/><path d="M${x} ${y}l14-9H${a + 14}L${a} ${y}Z" fill="${c}" opacity=".35"/>
    <path d="M${a} ${y}l14-9V${b - 9}L${a} ${b}Z" fill="${dark}"/><path d="M${a} ${y}l14-9V${b - 9}L${a} ${b}Z" fill="#00182b" opacity=".32"/>` + face(m, x, y, w, h, lh, big, v);
}
function blister(m, right, y) {
  const c = CATS[m.category][0], caps = m.form === 'caps' || /capsule/i.test(m.pack);
  const count = Math.min(+(m.pack.match(/\d+/) || [10])[0], 12), cols = Math.ceil(count / 2), W = cols * 23.5 + 6.5, x = right - W;
  let s = `<rect x="${x + 2}" y="${y + 4}" width="${W}" height="58" rx="6" fill="#00182b" opacity=".22"/><rect x="${x}" y="${y}" width="${W}" height="58" rx="6" fill="#d5dfe7"/><path d="M${x + 6} ${y}H${x + W * .5}L${x + W * .25} ${y + 58}H${x + 6}a6 6 0 0 1-6-6V${y + 6}a6 6 0 0 1 6-6Z" fill="#edf3f7"/><path d="M${x + 3} ${y + 29}H${x + W - 3}" stroke="#9fb1bf" stroke-dasharray="3 3"/>`;
  for (let i = 0; i < count; i++) {
    const cx = x + 15 + 23.5 * (i % cols), cy = y + 15 + 28 * (i / cols | 0);
    s += caps
      ? `<g transform="rotate(-32 ${cx} ${cy})"><rect x="${cx - 11}" y="${cy - 5.5}" width="22" height="11" rx="5.5" fill="#fff" stroke="#9fb1bf" stroke-width=".8"/><path d="M${cx} ${cy - 5.5}h5.5a5.5 5.5 0 0 1 0 11H${cx}Z" fill="${c}"/></g>`
      : `<circle cx="${cx}" cy="${cy + 1.2}" r="9.6" fill="#9fb1bf"/><circle cx="${cx}" cy="${cy}" r="9" fill="${m.id % 2 ? '#fff' : c}"/><path d="M${cx - 5.5} ${cy - 1}a6 6 0 0 1 5-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".75"/><path d="M${cx - 5} ${cy}h10" stroke="#00182b" opacity=".25"/>`;
  }
  return s;
}
const FORMS = {
  strip: (m, b, v) => carton(m, 10, 34, 156, 118, 74, b, v) + blister(m, 190, 128),
  box: (m, b, v) => carton(m, 40, 26, 106, 160, 92, b, v),
  syrup: (m, b, v, c, on) => `<path d="M150 146h34l-5 40h-24Z" fill="#fff" opacity=".6"/><path d="M152.500 164h29l-2.600 22h-24Z" fill="${c}" opacity=".85"/>
    <rect x="66" y="8" width="48" height="26" rx="4" fill="#fff"/><path d="M73 12v18M81 12v18M89 12v18M97 12v18M105 12v18" stroke="#b9c8d4" stroke-width="2.500"/><rect x="70" y="34" width="40" height="8" fill="#5a270a"/>
    <path d="M70 42h40c0 16 28 14 28 38v96q0 10-10 10H52q-10 0-10-10V80c0-24 28-22 28-38Z" fill="#8a4214"/><path d="M50 84c0-14 14-18 22-26-4 14-13 16-13 30v88h-9Z" fill="#fff" opacity=".28"/>
    <rect x="42" y="82" width="96" height="86" fill="#fff"/><path d="M42 168v-20c30-22 52 14 96-10v30Z" fill="${c}"/>${label(m, 50, 86, 80, 56, '#00294a', b)}`,
  lotion: (m, b, v, c) => `<path d="M80 10h40l4 34H76Z" fill="${c}"/><path d="M76 32h48l1 12H75Z" fill="#00182b" opacity=".22"/><path d="M68 44h64q14 4 14 22v106q0 14-14 14H68q-14 0-14-14V66q0-18 14-22Z" fill="#fff"/><path d="M132 44q14 4 14 22v106q0 14-14 14h-8q12 0 12-14V66q0-16-10-22Z" fill="#00182b" opacity=".13"/><path d="M54 142c34 14 50-26 92-14v44q0 14-14 14H68q-14 0-14-14Z" fill="${c}"/>${label(m, 62, 66, 74, 66, '#00294a', b)}`,
  tube: (m, b, v, c) => `<path d="M52 14H148L136 152H64Z" fill="#fff"/><path d="M50 6H150L148.500 24H51.500Z" fill="${c}"/><path d="M56 6v18M66 6v18M76 6v18M86 6v18M96 6v18M106 6v18M116 6v18M126 6v18M136 6v18M145 6v18" stroke="#00182b" opacity=".22" stroke-width="2"/>
    <path d="M58.300 86C90 78 86 122 138.800 120L136 152H64Z" fill="${c}"/><path d="M136 24h11.500L136 152h-9Z" fill="#00182b" opacity=".12"/><path d="M68 152h64l3 34H65Z" fill="#3f6787"/><path d="M78 158v24M88 158v24M100 158v24M112 158v24M122 158v24" stroke="#fff" opacity=".25" stroke-width="2"/>${label(m, 63, 32, 70, 54, '#00294a', b)}`,
  drops: (m, b, v, c) => carton(m, 14, 44, 82, 142, 82, b, v === 1 ? 2 : v) + `<path d="M136 48 141 18q4-6 8 0l5 30Z" fill="#fff"/><rect x="126" y="48" width="38" height="24" rx="3" fill="${c}"/><path d="M133 52v16M140 52v16M147 52v16M154 52v16" stroke="#00182b" opacity=".25" stroke-width="2"/>
    <path d="M130 72h30c0 14 24 12 24 30v74q0 10-10 10h-58q-10 0-10-10v-74c0-18 24-16 24-30Z" fill="#fff"/><path d="M174 90c6 3 10 6 10 12v74q0 10-10 10h-6q8 0 8-10v-74c0-6-1-9-2-12Z" fill="#00182b" opacity=".13"/><rect x="106" y="150" width="78" height="22" fill="${c}"/>${label(m, 112, 106, 60, 38, '#00294a')}`,
  inhaler: (m, b, v, c, on) => `<rect x="66" y="6" width="52" height="62" rx="8" fill="#cfd9e1"/><rect x="73" y="12" width="9" height="52" rx="4" fill="#fff"/><path d="M58 40h68v84l52 14q8 2 7 10l-4 30q-2 9-10 8L74 182q-16-3-16-18Z" fill="${c}"/><path d="M126 124l52 14q8 2 7 10l-4 30q-2 9-10 8l-12-1 10-46Z" fill="#00294a"/><path d="M58 40h10v128q0 8 6 14-16-3-16-18Z" fill="#00182b" opacity=".18"/>
    <rect x="66" y="58" width="54" height="62" rx="3" fill="#fff"/>${label(m, 69, 64, 48, 50, '#00294a', b)}`,
  vial: (m, b, v, c) => carton(m, 14, 44, 88, 142, 84, b, v === 1 ? 2 : v) + `<rect x="126" y="58" width="44" height="12" rx="3" fill="${c}"/><rect x="122" y="70" width="52" height="16" rx="2" fill="#b9c8d4"/><rect x="128" y="86" width="40" height="10" fill="#e4eef5"/><path d="M128 96h40c0 8 18 8 18 20v60q0 10-10 10h-56q-10 0-10-10v-60c0-12 18-12 18-20Z" fill="#e4eef5"/><rect x="110" y="124" width="76" height="46" fill="#fff"/><rect x="110" y="160" width="76" height="10" fill="${c}"/><path d="M116 116q0-6 8-10v72h-3q-5 0-5-6Z" fill="#fff" opacity=".8"/>${label(m, 116, 127, 64, 32, '#00294a')}`,
};
FORMS.caps = FORMS.strip;
function pack(m, big) {
  const [c, on] = CATS[m.category];
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="187" rx="92" ry="6" fill="#00182b" opacity=".18"/>${FORMS[m.form](m, big, [1, 0, 2, 3][(m.id - 1) % 4], c, on)}</svg>`;
}
