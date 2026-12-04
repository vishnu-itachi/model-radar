'use strict';

const elements = Object.fromEntries(
  [...document.querySelectorAll('[id]')].map(element => [element.id, element])
);
const providers = { opencode: 'OpenCode', openrouter: 'OpenRouter' };
const routeFilters = [...document.querySelectorAll('.route-filter')];
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const numberFormat = new Intl.NumberFormat();
const day = 24 * 60 * 60 * 1000;
let models = [];

function element(tag, className, content) {
  const node = document.createElement(tag);
  node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function formatDate(value) {
  return dateFormat.format(new Date(value));
}

function formatContext(count) {
  return count > 0 ? numberFormat.format(count) + ' tokens' : 'Not listed';
}

function configureCopy(button, code) {
  const label = button.textContent;
  let reset;
  button.setAttribute('aria-label', `${label}: ${code.textContent}`);
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
      elements['copy-status'].textContent = 'Copied ' + code.textContent;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = 'Selected';
      elements['copy-status'].textContent = 'Model ID selected. Use your keyboard to copy it.';
    }
    reset = setTimeout(() => { button.textContent = label; }, 2000);
  });
}

function makeRow(model) {
  const row = element('li', 'model-grid model-row');
  const main = element('div', 'model-main');
  const code = element('code', 'model-id', model.id);
  main.append(element('strong', 'model-name', model.name), code);

  const date = element('div', 'model-date');
  if (model.date) {
    const time = element('time', '', formatDate(model.date));
    time.dateTime = model.date;
    date.append(element('span', '', model.route === 'openrouter' ? 'Listed' : 'Released'), time);
  } else {
    date.textContent = 'Date not listed';
  }

  const provider = element('span', 'route-chip ' + model.route);
  const dot = element('span', 'provider-dot ' + model.route);
  dot.setAttribute('aria-hidden', 'true');
  provider.append(dot, providers[model.route]);

  const copy = element('button', 'copy', 'Copy ID');
  copy.type = 'button';
  configureCopy(copy, code);
  row.append(
    main,
    provider,
    element('span', 'model-context', formatContext(model.context)),
    date,
    copy
  );
  return row;
}

function byNewest(a, b) {
  return (b.date || '').localeCompare(a.date || '') || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

function renderModels() {
  const query = elements.search.value.trim().toLowerCase();
  const route = elements.route.value;
  const matches = models.filter(model =>
    (!route || model.route === route) &&
    (model.name.toLowerCase().includes(query) || model.id.toLowerCase().includes(query))
  );
  const sorts = {
    newest: byNewest,
    context: (a, b) => (b.context || 0) - (a.context || 0) || byNewest(a, b),
    name: (a, b) => a.name.localeCompare(b.name) || byNewest(a, b)
  };
  matches.sort(sorts[elements.sort.value]);
  elements['model-list'].replaceChildren(...matches.map(makeRow));
  elements['model-list'].hidden = matches.length === 0;
  elements['column-labels'].hidden = matches.length === 0;
  elements['result-count'].textContent = numberFormat.format(matches.length) + (matches.length === 1 ? ' model' : ' models');
  elements.empty.textContent = models.length ? 'No models match those filters.' : 'No eligible free coding models in this scan.';
  elements.empty.hidden = matches.length > 0;
  elements.clear.hidden = matches.length > 0 || (!query && !route);
}

function renderSpotlight() {
  const newest = models.filter(model => model.route === 'opencode' && model.date).sort(byNewest)[0];
  if (!newest) return;
  elements['spotlight-name'].textContent = newest.name;
  elements['spotlight-id'].textContent = newest.id;
  configureCopy(elements['spotlight-copy'], elements['spotlight-id']);
  elements.spotlight.hidden = false;
}

function renderRadar(checkedAt) {
  const signals = [];
  for (const button of routeFilters) {
    const { route } = button.dataset;
    const matching = models.filter(model => model.route === route);
    const dated = matching.filter(model => model.date).sort(byNewest);
    elements[route + '-count'].textContent = numberFormat.format(matching.length);
    button.disabled = matching.length === 0;
    button.setAttribute('aria-label', `${providers[route]}: browse ${matching.length} ${matching.length === 1 ? 'model' : 'models'}`);

    const side = route === 'opencode' ? -1 : 1;
    dated.forEach((model, index) => {
      // Use one semicircle per provider. Distance from the center encodes age;
      // evenly spaced angles keep nearby dates from landing on the same point.
      const age = Math.max(0, (checkedAt - Date.parse(model.date)) / day);
      const angle = ((index + 0.5) / dated.length - 0.5) * Math.PI;
      const radius = 8 + 38 * Math.sqrt(Math.min(age / 365, 1));
      const signal = element('span', 'signal ' + route + (age <= 30 ? ' fresh' : ''));
      signal.style.left = `${50 + side * radius * Math.cos(angle)}%`;
      signal.style.top = `${50 + radius * Math.sin(angle)}%`;
      signals.push(signal);
    });
  }
  elements.signals.replaceChildren(...signals);
}

async function loadCatalog() {
  try {
    const response = await fetch('./data/t3-models.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Catalog request failed');
    const snapshot = await response.json();
    const checkedAt = Date.parse(snapshot.checked_at);
    if (!Number.isFinite(checkedAt)) {
      elements['scan-status'].textContent = 'No current scan';
      elements.empty.textContent = 'No provider-verified snapshot is available. Refresh the catalog to see current models.';
      return;
    }
    models = snapshot.models;
    const stale = Date.now() - checkedAt > 2 * day;
    elements['scan-status'].parentElement.dataset.state = stale ? 'stale' : 'current';
    elements['scan-status'].textContent = (stale ? 'Last successful check: ' : 'Catalog checked ') + formatDate(checkedAt);
    if (stale) {
      elements['catalog-notice'].textContent = 'This scan is more than two days old. Check the providers’ current lists before selecting a model.';
      elements['catalog-notice'].hidden = false;
    } else {
      renderSpotlight();
    }
    renderRadar(checkedAt);
    elements.filters.hidden = models.length === 0;
    renderModels();
  } catch {
    elements['scan-status'].textContent = 'Catalog unavailable';
    elements.empty.textContent = 'Could not load the catalog. Reload the page to try again.';
    elements.empty.hidden = false;
  }
}

elements.search.addEventListener('input', renderModels);
elements.route.addEventListener('change', renderModels);
elements.sort.addEventListener('change', renderModels);
for (const button of routeFilters) {
  button.addEventListener('click', () => {
    elements.route.value = button.dataset.route;
    elements.search.value = '';
    renderModels();
    const catalog = elements.models;
    catalog.focus({ preventScroll: true });
    catalog.scrollIntoView();
  });
}
elements.clear.addEventListener('click', () => {
  elements.search.value = '';
  elements.route.value = '';
  renderModels();
  elements.search.focus();
});
loadCatalog();
