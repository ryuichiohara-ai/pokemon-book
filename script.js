const BASE = 'https://pokeapi.co/api/v2';
const cache = new Map();

const grid        = document.getElementById('pokemon-grid');
const loading     = document.getElementById('loading');
const detailSec   = document.getElementById('detail-section');
const closeBtn    = document.getElementById('close-detail');
const searchInput = document.getElementById('search-input');
const searchBtn   = document.getElementById('search-btn');

const statMeta = [
  { key: 'hp',              label: 'HP',   cls: 'stat-hp'    },
  { key: 'attack',          label: '攻撃', cls: 'stat-atk'   },
  { key: 'defense',         label: '防御', cls: 'stat-def'   },
  { key: 'special-attack',  label: '特攻', cls: 'stat-spatk' },
  { key: 'special-defense', label: '特防', cls: 'stat-spdef' },
  { key: 'speed',           label: '素早', cls: 'stat-spd'   },
];

async function apiFetch(url) {
  if (cache.has(url)) return cache.get(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status}`);
  const data = await res.json();
  cache.set(url, data);
  return data;
}

function showError(msg) {
  const existing = document.getElementById('error-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'error-toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

async function getJaName(id) {
  try {
    const species = await apiFetch(`${BASE}/pokemon-species/${id}`);
    const entry = species.names.find(n => n.language.name === 'ja');
    return entry ? entry.name : null;
  } catch {
    return null;
  }
}

async function showDetail(nameOrId) {
  try {
    const data = await apiFetch(`${BASE}/pokemon/${nameOrId}`);
    const jaName = await getJaName(data.id);

    document.getElementById('detail-number').textContent = `No. ${String(data.id).padStart(3, '0')}`;
    document.getElementById('detail-name-ja').textContent = jaName || data.name;
    document.getElementById('detail-name-en').textContent = data.name;

    const img = document.getElementById('detail-image');
    img.src = data.sprites.other['official-artwork'].front_default
           || data.sprites.front_default
           || '';
    img.alt = data.name;

    const typesEl = document.getElementById('detail-types');
    typesEl.innerHTML = data.types
      .map(t => `<span class="type-badge type-${t.type.name}">${t.type.name}</span>`)
      .join('');

    document.getElementById('detail-height').innerHTML =
      `身長: <strong>${(data.height / 10).toFixed(1)} m</strong>`;
    document.getElementById('detail-weight').innerHTML =
      `体重: <strong>${(data.weight / 10).toFixed(1)} kg</strong>`;

    document.getElementById('detail-abilities').innerHTML =
      data.abilities.map(a =>
        `<span class="ability-badge">${a.ability.name}${a.is_hidden ? ' <em>(隠)</em>' : ''}</span>`
      ).join('');

    const statsEl = document.getElementById('detail-stats');
    statsEl.innerHTML = data.stats.map(s => {
      const meta = statMeta.find(m => m.key === s.stat.name) || { label: s.stat.name, cls: 'stat-hp' };
      const pct = Math.min(100, Math.round(s.base_stat / 255 * 100));
      return `<div class="stat-row">
        <span class="stat-label">${meta.label}</span>
        <span class="stat-value">${s.base_stat}</span>
        <div class="stat-bar-wrap">
          <div class="stat-bar ${meta.cls}" style="width:${pct}%"></div>
        </div>
      </div>`;
    }).join('');

    detailSec.classList.remove('hidden');
    detailSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    showError(`「${nameOrId}」は見つかりませんでした`);
  }
}

function doSearch() {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) return;
  showDetail(q);
}

searchBtn.addEventListener('click', doSearch);
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
closeBtn.addEventListener('click', () => detailSec.classList.add('hidden'));

async function loadGrid() {
  loading.classList.remove('hidden');
  try {
    const list = await apiFetch(`${BASE}/pokemon?limit=151&offset=0`);
    list.results.forEach((p, i) => {
      const id = i + 1;
      const card = document.createElement('div');
      card.className = 'poke-card';
      const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
      card.innerHTML = `
        <img src="${spriteUrl}" alt="${p.name}" loading="lazy">
        <span class="poke-num">#${String(id).padStart(3, '0')}</span>
        <span class="poke-name">${p.name}</span>
      `;
      card.addEventListener('click', () => showDetail(id));
      grid.appendChild(card);
    });
  } catch {
    showError('一覧の読み込みに失敗しました');
  } finally {
    loading.classList.add('hidden');
  }
}

loadGrid();
