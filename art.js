// Draws a medicine pack as SVG from its name and category.
const STYLES = {
  'Anti-diabetic':        { main: '#1f5fd1', extra: '#bfe0ff', shape: 'dots' },
  'Antibiotics':          { main: '#0f6b5c', extra: '#a7f0d0', shape: 'pills' },
  'Anticancer Drugs':     { main: '#7a2f5d', extra: '#f7bcd3', shape: 'diamonds' },
  'Cardiovascular':       { main: '#c8102e', extra: '#ffb9bd', shape: 'heart' },
  'Cough & Cold':         { main: '#00487e', extra: '#7fd1ff', shape: 'waves' },
  'Eye Care':             { main: '#0a7480', extra: '#b9f3ee', shape: 'eye' },
  'Gastrointestinal':     { main: '#c22a55', extra: '#f7a3b8', shape: 'waves' },
  'Hormonal Medications': { main: '#5b3493', extra: '#c3a4e6', shape: 'diamonds' },
  'Pain Relief':          { main: '#ffd21f', extra: '#e5382a', shape: 'rings' },
  'Respiratory':          { main: '#74bdf2', extra: '#00487e', shape: 'rings' },
  'Skin Care':            { main: '#f9bd9f', extra: '#b8502b', shape: 'waves' },
  'Topical Medications':  { main: '#a8401f', extra: '#ffd3a6', shape: 'stripes' },
  'Vitamins':             { main: '#ff9430', extra: '#ffe27a', shape: 'sun' },
};

const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');

// Every pattern fills a 100 by 100 square.
const PATTERNS = {
  dots: c => repeat(25, i => `<circle cx="${10 + 20 * (i % 5)}" cy="${10 + 20 * Math.floor(i / 5)}" r="${3 + i % 5}" fill="${c}"/>`),
  pills: c => repeat(9, i => `<rect x="${3 + 33 * (i % 3)}" y="${12 + 33 * Math.floor(i / 3)}" width="28" height="12" rx="6" fill="${i % 2 ? '#fff' : c}" transform="rotate(${i * 40} ${17 + 33 * (i % 3)} ${18 + 33 * Math.floor(i / 3)})"/>`),
  diamonds: c => repeat(9, i => `<rect x="${7 + 33 * (i % 3)}" y="${7 + 33 * Math.floor(i / 3)}" width="20" height="20" fill="${i % 2 ? '#fff' : c}" transform="rotate(45 ${17 + 33 * (i % 3)} ${17 + 33 * Math.floor(i / 3)})"/>`),
  heart: c => `<path d="M50 88C10 58 8 38 14 27 24 10 44 14 50 32 56 14 76 10 86 27 92 38 90 58 50 88Z" fill="${c}"/>`,
  waves: c => repeat(5, i => `<path d="M-5 ${12 + 20 * i}C15 ${-4 + 20 * i} 30 ${28 + 20 * i} 50 ${12 + 20 * i}S85 ${28 + 20 * i} 105 ${12 + 20 * i}" fill="none" stroke="${i % 2 ? '#fff' : c}" stroke-width="8"/>`),
  eye: c => `<ellipse cx="50" cy="50" rx="46" ry="30" fill="${c}"/><circle cx="50" cy="50" r="20" fill="#00294a"/><circle cx="50" cy="50" r="8" fill="#fff"/>`,
  rings: c => `<circle cx="50" cy="50" r="46" fill="${c}"/><circle cx="50" cy="50" r="31" fill="#fff"/><circle cx="50" cy="50" r="16" fill="${c}"/>`,
  stripes: c => repeat(6, i => `<path d="M${-60 + 32 * i} 100 ${10 + 32 * i} 0" stroke="${i % 2 ? '#fff' : c}" stroke-width="11"/>`),
  sun: c => repeat(12, i => `<path d="M50 50 44-8h12Z" fill="${c}" transform="rotate(${30 * i} 50 50)"/>`) + '<circle cx="50" cy="50" r="22" fill="#fff"/>',
};

const escapeText = text => String(text).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

function pattern(style, x, y, width, height) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${style.main}"/>
    <svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">${PATTERNS[style.shape](style.extra)}</svg>`;
}

// The name, one word per line, as large as the label allows.
function label(name, x, y, width, height) {
  const strength = name.match(/\s([\d.]+\s?(?:mg|mcg|ml|IU|%))$/i);
  const words = (strength ? name.slice(0, strength.index) : name).split(' ');
  const lines = strength ? [...words, strength[1]] : words;
  const longest = Math.max(...lines.map(line => line.length));
  const size = Math.min(22, width / (longest * 0.54), height / (lines.length * 1.02));
  return lines.map((line, i) =>
    `<text x="${x}" y="${(y + size * (0.85 + i * 1.02)).toFixed(1)}" font-size="${size.toFixed(1)}" font-weight="${strength && i === lines.length - 1 ? 400 : 800}" style="font-stretch:82%">${escapeText(line)}</text>`).join('');
}

const PACKS = {
  box: (name, s) => `<path d="M4 16 18 4H136L122 16Z" fill="#fff" stroke="#b9c8d2"/><path d="M122 16 136 4V174L122 186Z" fill="${s.main}"/><path d="M122 16 136 4V174L122 186Z" fill="#0004"/>
    <rect x="4" y="16" width="118" height="170" fill="#fff" stroke="#b9c8d2"/>${pattern(s, 4, 88, 118, 98)}${label(name, 13, 25, 101, 58)}`,
  bottle: (name, s) => `<rect x="44" y="4" width="52" height="30" rx="5" fill="${s.extra}"/><path d="M52 34H88V46C88 58 122 58 122 78V178Q122 186 114 186H26Q18 186 18 178V78C18 58 52 58 52 46Z" fill="${s.main}"/>
    <rect x="18" y="84" width="104" height="66" fill="#fff"/>${label(name, 26, 90, 88, 56)}${pattern(s, 18, 150, 104, 26)}`,
  tube: (name, s) => `<path d="M16 6H124L110 156H30Z" fill="#fff" stroke="#b9c8d2"/><path d="M16 6H124V18H17Z" fill="${s.extra}"/>${label(name, 32, 26, 76, 64)}
    ${pattern(s, 31, 98, 78, 58)}<path d="M36 156H104L108 186H32Z" fill="#5b7a94"/>`,
  dropper: (name, s) => `<path d="M62 44 66 8Q70 2 74 8L78 44Z" fill="${s.extra}" stroke="#00294a55"/><rect x="54" y="44" width="32" height="18" fill="${s.main}"/>
    <path d="M54 62H86C86 74 116 72 116 92V178Q116 186 108 186H32Q24 186 24 178V92C24 72 54 74 54 62Z" fill="#fff" stroke="#9fb4bf"/>${label(name, 32, 92, 76, 50)}${pattern(s, 24, 146, 92, 30)}`,
  tub: (name, s) => `<rect x="16" y="22" width="108" height="32" rx="6" fill="${s.extra}"/><rect x="10" y="54" width="120" height="132" rx="12" fill="${s.main}"/>
    <rect x="10" y="72" width="120" height="50" fill="#fff"/>${label(name, 20, 76, 100, 42)}${pattern(s, 10, 122, 120, 50)}`,
};

function drawPack(name, category) {
  let kind = 'box';
  if (/syrup/i.test(name)) kind = 'bottle';
  else if (/cream|ointment|gel$/i.test(name)) kind = 'tube';
  else if (category === 'Eye Care' || /insulin/i.test(name)) kind = 'dropper';
  else if (category === 'Vitamins') kind = 'tub';
  return `<svg class="pack" viewBox="0 0 140 190" aria-hidden="true" fill="#00294a">${PACKS[kind](name, STYLES[category])}</svg>`;
}

const drawBadge = category =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${pattern(STYLES[category], 0, 0, 100, 100)}</svg>`;
