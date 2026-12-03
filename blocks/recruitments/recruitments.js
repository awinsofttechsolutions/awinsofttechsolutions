const DATA_URL = '/json/recruitments.json';
const ICON_BASE_PATH = '/media/icons';
let recruitmentsInstanceCount = 0;

const FIELDS = {
  id: 'Id',
  category: 'Technology',
  title: 'Position',
  expertise: 'Expertise',
  description: 'Description',
  experience: 'Experience',
  location: 'Location',
  mode: 'Work Mode',
  type: 'Employment Type',
  vacancies: 'Vacancies',
  status: 'Status',
  skills: 'Skills',
  applyButton: 'Apply J Button',
  applyLink: 'Apply J Link',
  viewButton: 'View JD Button',
};

const FILTERS = [
  {
    key: 'category',
    field: FIELDS.category,
    label: 'Category',
    defaultLabel: 'All Categories',
    icon: 'category',
    aliases: ['category', 'technology'],
  },
  {
    key: 'location',
    field: FIELDS.location,
    label: 'Location',
    defaultLabel: 'All Locations',
    icon: 'location-on',
    aliases: ['location'],
  },
  {
    key: 'type',
    field: FIELDS.type,
    label: 'Type',
    defaultLabel: 'All Types',
    icon: 'description',
    aliases: ['type', 'employment type'],
  },
  {
    key: 'mode',
    field: FIELDS.mode,
    label: 'Mode',
    defaultLabel: 'All Modes',
    icon: 'laptop-mac',
    aliases: ['mode', 'work mode'],
  },
];

function getValue(item, field) {
  return String(item?.[field] ?? '').trim();
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function normalize(value) {
  return String(value ?? '').trim().toLocaleLowerCase();
}

function getIconName(name) {
  return String(name ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCategoryAnchorId(name) {
  return normalize(name).startsWith('adobe') ? 'adobe' : getIconName(name);
}

function getCategoryFromHash(categories) {
  const anchorId = window.location.hash.slice(1).toLowerCase();
  return categories.find((category) => getCategoryAnchorId(category) === anchorId) || '';
}

function getJobFromHash(jobs) {
  const anchorId = window.location.hash.slice(1).toLowerCase();
  return jobs.find((job) => getValue(job, FIELDS.id).toLowerCase() === anchorId) || null;
}

function setCategoryHash(category) {
  const url = new URL(window.location.href);
  url.hash = category ? getCategoryAnchorId(category) : '';
  window.history.replaceState(null, '', url);
}

function getIcon(name, className = '', basePath = ICON_BASE_PATH) {
  const iconName = getIconName(name);
  if (!iconName) return '';

  return `
    <span class="icon icon-${iconName} ${className}" aria-hidden="true">
      <img
        src="${basePath}/${iconName}.png"
        data-icon-name="${iconName}"
        alt=""
        width="18"
        height="18"
        loading="lazy"
        decoding="async"
      >
    </span>
  `;
}

function getCategoryIcon(name, className = '') {
  return getIcon(getCategoryAnchorId(name), className, `${ICON_BASE_PATH}/stacks`);
}

function getTechnologyIcon(name, className = '') {
  const iconName = normalize(name).startsWith('adobe')
    ? 'adobe'
    : getIconName(name);
  return getIcon(iconName, className, `${ICON_BASE_PATH}/stacks`);
}

function updateAuthoredIcon(cell) {
  const icon = cell?.querySelector('.icon');
  if (!icon) return;

  const image = icon.querySelector('img');
  const name = image?.dataset.iconName
    || icon.className.match(/icon-([a-z0-9-]+)/i)?.[1];

  if (!name) return;

  const iconName = getIconName(name);
  icon.classList.add(`icon-${iconName}`);
  icon.setAttribute('aria-hidden', 'true');

  if (image) {
    image.src = `${ICON_BASE_PATH}/${iconName}.png`;
    image.alt = '';
    image.width = 20;
    image.height = 20;
    image.loading = 'lazy';
    image.decoding = 'async';
  }

  const paragraph = icon.closest('p');
  if (paragraph && paragraph.parentElement === cell) {
    paragraph.replaceWith(icon);
  }
}

function getDataUrl(block) {
  const link = block.querySelector('a[href]');
  const row = link?.closest('div');

  if (row) {
    row.classList.add('jobs-data-source');
  }

  return link?.getAttribute('href') || DATA_URL;
}

function getAuthoredText(cell, fallback = '') {
  const paragraphs = [...(cell?.querySelectorAll('p') || [])];
  const paragraph = paragraphs.find((item) => !item.querySelector('.icon'));

  return paragraph?.textContent.trim()
    || cell?.querySelector('ul li')?.textContent.trim()
    || fallback;
}

function createOption(value, label) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  return option;
}

function uniqueValues(items, field) {
  const values = items
    .map((item) => getValue(item, field))
    .filter(Boolean);

  return [...new Map(
    values.map((value) => [normalize(value), value]),
  ).values()].sort((a, b) => a.localeCompare(b));
}

function populateSelect(select, values, defaultLabel) {
  if (!select) return;

  const previousValue = select.value;
  select.replaceChildren(createOption('', defaultLabel));

  values.forEach((value) => {
    select.append(createOption(value, value));
  });

  if (values.some((value) => normalize(value) === normalize(previousValue))) {
    select.value = previousValue;
  }
}

function syncFilterDropdown(select, rebuildOptions = false) {
  const wrapper = select.closest('.jobs-filter-select-wrapper');
  const trigger = wrapper?.querySelector('.jobs-filter-select-trigger');
  const value = wrapper?.querySelector('.jobs-filter-select-value');
  const list = wrapper?.querySelector('.jobs-filter-select-list');

  if (!trigger || !value || !list) return;

  if (rebuildOptions) {
    list.replaceChildren();

    [...select.options].forEach((option) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'jobs-filter-select-option';
      item.textContent = option.textContent;
      item.dataset.value = option.value;
      item.disabled = option.disabled;
      item.setAttribute('role', 'option');
      list.append(item);
    });
  }

  const selected = select.options[select.selectedIndex];
  value.textContent = selected?.textContent || select.options[0]?.textContent || '';
  trigger.classList.toggle('is-placeholder', !select.value);

  list.querySelectorAll('.jobs-filter-select-option').forEach((item) => {
    const isSelected = item.dataset.value === select.value;
    item.setAttribute('aria-selected', String(isSelected));
    item.classList.toggle('is-selected', isSelected);
    item.classList.remove('is-focused');
  });
}

function enhanceFilterDropdown(select, label) {
  const wrapper = select.parentElement;
  const trigger = document.createElement('button');
  const value = document.createElement('span');
  const arrow = document.createElement('span');
  const list = document.createElement('div');

  trigger.type = 'button';
  trigger.className = 'jobs-filter-select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-labelledby', label.id);

  list.id = `${select.id}-options`;
  list.className = 'jobs-filter-select-list';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', label.id);
  list.hidden = true;

  trigger.setAttribute('aria-controls', list.id);
  value.className = 'jobs-filter-select-value';
  arrow.className = 'jobs-filter-select-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  trigger.append(value, arrow);
  wrapper.append(trigger, list);

  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const closeList = () => {
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    wrapper.classList.remove('is-open');
    list.querySelectorAll('.is-focused')
      .forEach((item) => item.classList.remove('is-focused'));
  };

  const openList = () => {
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    wrapper.classList.add('is-open');

    const selected = list.querySelector('.is-selected')
      || list.querySelector('.jobs-filter-select-option:not(:disabled)');
    selected?.classList.add('is-focused');
    selected?.scrollIntoView({ block: 'nearest' });
  };

  const focusOption = (index) => {
    const options = [...list.querySelectorAll('.jobs-filter-select-option:not(:disabled)')];
    options.forEach((item) => item.classList.remove('is-focused'));

    const target = options[index];
    if (target) {
      target.classList.add('is-focused');
      target.scrollIntoView({ block: 'nearest' });
    }
  };

  syncFilterDropdown(select, true);
  select.addEventListener('change', () => syncFilterDropdown(select));
  list.addEventListener('click', (event) => {
    const item = event.target.closest('.jobs-filter-select-option');
    if (!item || item.disabled) return;

    select.value = item.dataset.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    closeList();
    trigger.focus();
  });

  label.addEventListener('click', () => trigger.focus());
  trigger.addEventListener('click', () => {
    if (list.hidden) {
      openList();
    } else {
      closeList();
    }
  });

  trigger.addEventListener('keydown', (event) => {
    const options = [...list.querySelectorAll('.jobs-filter-select-option:not(:disabled)')];
    const focused = options.findIndex((item) => item.classList.contains('is-focused'));
    const selected = options.findIndex((item) => item.dataset.value === select.value);
    let next = focused >= 0 ? focused : Math.max(selected, 0);

    if (event.key === 'ArrowDown') {
      next = Math.min(next + 1, options.length - 1);
    } else if (event.key === 'ArrowUp') {
      next = Math.max(next - 1, 0);
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = options.length - 1;
    } else if (event.key === 'Escape') {
      closeList();
      return;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();

      if (list.hidden) {
        openList();
      } else {
        list.querySelector('.is-focused')?.click();
      }

      return;
    } else {
      return;
    }

    event.preventDefault();
    if (list.hidden) openList();
    focusOption(next);
  });

  list.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeList();
      trigger.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!wrapper.contains(event.target)) closeList();
  });
}

function createFilterControl(cell, config, instanceId) {
  updateAuthoredIcon(cell);

  const select = document.createElement('select');
  select.id = `${instanceId}-${config.key}-filter`;
  select.className = 'jobs-filter-select';
  select.setAttribute('aria-label', config.label);
  select.append(createOption('', config.defaultLabel));

  const selectWrapper = document.createElement('div');
  selectWrapper.className = 'jobs-filter-select-wrapper';
  selectWrapper.append(select);

  const label = document.createElement('label');
  label.className = 'jobs-filter-label';
  label.id = `${select.id}-label`;

  const authoredLabel = getAuthoredText(cell, config.label);
  const labelIcon = cell.querySelector('.icon');
  const labelText = document.createElement('span');

  labelText.textContent = authoredLabel;
  if (labelIcon) label.append(labelIcon);
  label.append(labelText);

  enhanceFilterDropdown(select, label);

  cell.querySelectorAll('p, ul').forEach((element) => element.remove());
  cell.append(label, selectWrapper);
  cell.classList.add('jobs-filter-field');

  return select;
}

function findFilterCell(cells, config, usedCells) {
  const cell = cells.find((candidate) => {
    if (usedCells.has(candidate)) return false;

    const label = normalize(getAuthoredText(candidate));
    return config.aliases.some((alias) => label.includes(alias));
  });

  return cell || cells.find((candidate) => !usedCells.has(candidate));
}

function createSearchControls(block) {
  const rows = [...block.children];
  const firstRow = rows[0];
  const secondRow = rows[1];

  const firstCells = [...(firstRow?.children || [])];
  const secondCells = [...(secondRow?.children || [])];

  if (!firstRow || !secondRow || !firstCells[0]) {
    throw new Error('Recruitments block structure is incomplete.');
  }

  recruitmentsInstanceCount += 1;
  const instanceId = `recruitments-${recruitmentsInstanceCount}`;
  const searchCell = firstCells[0];
  const toggleCell = firstCells[1] || document.createElement('div');
  if (!firstCells[1]) firstRow.append(toggleCell);
  const searchParagraph = [...searchCell.querySelectorAll('p')]
    .find((item) => !item.querySelector('.icon'));
  const searchPlaceholder = searchParagraph?.textContent.trim() || '';

  updateAuthoredIcon(searchCell);
  updateAuthoredIcon(toggleCell);

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.id = `${instanceId}-search-input`;
  searchInput.className = 'jobs-search-input';
  if (searchPlaceholder) searchInput.placeholder = searchPlaceholder;
  searchInput.autocomplete = 'off';
  searchInput.setAttribute(
    'aria-label',
    searchPlaceholder || 'Search jobs, roles, skills, or keywords',
  );

  if (searchParagraph) {
    searchParagraph.replaceWith(searchInput);
  } else {
    searchCell.append(searchInput);
  }

  searchCell.classList.add('jobs-search-field', 'jobs-search-keyword');

  const toggleLabel = getAuthoredText(toggleCell, 'Filters');
  const toggleButton = document.createElement('button');
  toggleButton.type = 'button';
  toggleButton.className = 'jobs-filter-toggle';
  toggleButton.setAttribute('aria-expanded', 'false');
  toggleButton.setAttribute('aria-controls', `${instanceId}-filter-row`);

  const label = document.createElement('span');
  label.textContent = toggleLabel;

  const toggleIcon = toggleCell.querySelector('.icon');

  const chevron = document.createElement('span');
  chevron.className = 'jobs-filter-chevron';
  chevron.setAttribute('aria-hidden', 'true');

  if (toggleIcon) toggleButton.append(toggleIcon);
  toggleButton.append(label, chevron);

  const toggleParagraph = [...toggleCell.querySelectorAll('p')]
    .find((item) => !item.querySelector('.icon'));

  if (toggleParagraph) {
    toggleParagraph.replaceWith(toggleButton);
  } else {
    toggleCell.append(toggleButton);
  }

  toggleCell.classList.add('jobs-filter-toggle-cell');
  firstRow.classList.add('jobs-search-row');

  const filterRow = document.createElement('div');
  filterRow.id = `${instanceId}-filter-row`;
  filterRow.className = 'jobs-filter-row';
  filterRow.hidden = true;

  const filterControls = {};
  const usedCells = new Set();

  FILTERS.forEach((config) => {
    const cell = findFilterCell(secondCells, config, usedCells)
      || document.createElement('div');
    usedCells.add(cell);
    const select = createFilterControl(cell, config, instanceId);

    filterControls[config.key] = select;
    filterRow.append(cell);
  });

  secondRow.replaceWith(filterRow);

  const searchHub = document.createElement('div');
  searchHub.className = 'jobs-search-hub';
  firstRow.before(searchHub);
  searchHub.append(firstRow, filterRow);

  return {
    instanceId,
    searchInput,
    toggleButton,
    chevron,
    filterRow,
    filterControls,
    searchHub,
  };
}

function createJobCard(job) {
  const id = getValue(job, FIELDS.id);
  const category = getValue(job, FIELDS.category);
  const title = getValue(job, FIELDS.title);
  const expertise = getValue(job, FIELDS.expertise);
  const description = getValue(job, FIELDS.description);
  const location = getValue(job, FIELDS.location);
  const mode = getValue(job, FIELDS.mode);
  const type = getValue(job, FIELDS.type);
  const experience = getValue(job, FIELDS.experience);
  const vacancies = getValue(job, FIELDS.vacancies);

  return `
    <article class="job-card" id="${escapeHTML(id)}" data-job-id="${escapeHTML(id)}">
      <div class="job-card-accent"></div>
      <div class="job-card-main">
        <div class="job-card-heading">
          <div class="job-role-icon">
            ${getTechnologyIcon(category, 'job-technology-icon')}
          </div>
          <div class="job-heading-content">
            <h2 class="job-title">${escapeHTML(title)}</h2>
            ${expertise ? `<p class="job-expertise">${escapeHTML(expertise)}</p>` : ''}
          </div>
        </div>
        ${description ? `<p class="job-description">${escapeHTML(description)}</p>` : ''}
      </div>
      <div class="job-divider"></div>
      <div class="job-card-footer">
        <div class="job-meta">
          ${location ? `<span class="job-meta-item">${getIcon('location')}<span>${escapeHTML(location)}</span></span>` : ''}
          ${type ? `<span class="job-meta-item">${getIcon('work')}<span>${escapeHTML(type)}</span></span>` : ''}
          ${mode ? `<span class="job-meta-item">${getIcon('schedule')}<span>${escapeHTML(mode)}</span></span>` : ''}
          ${experience ? `<span class="job-meta-item">${getIcon('experience')}<span>${escapeHTML(experience)}</span></span>` : ''}
          ${vacancies ? `<span class="job-meta-item job-vacancies">${getIcon('group')}<span>${escapeHTML(vacancies)} vacancies</span></span>` : ''}
        </div>
        <div class="job-actions">
          <button type="button" class="job-button job-button-secondary" data-view-jd="${escapeHTML(id)}">
            ${escapeHTML(getValue(job, FIELDS.viewButton) || 'View Full Job Description')}
          </button>
          <button type="button" class="job-button job-button-primary" data-apply-job="${escapeHTML(id)}">
            ${escapeHTML(getValue(job, FIELDS.applyButton) || 'Apply for this job')}
          </button>
        </div>
      </div>
    </article>
  `;
}

function createList(content) {
  const items = String(content ?? '')
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!items.length) {
    return '<p class="job-modal-empty">No information available.</p>';
  }

  return `<ul class="job-modal-list">${items.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`;
}

function createSkills(content) {
  const skills = String(content ?? '')
    .split(/[,;\r\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!skills.length) {
    return '<p class="job-modal-empty">No skills listed.</p>';
  }

  return `<div class="job-modal-skills">${skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join('')}</div>`;
}

/**
 * Decorates the recruitment block and initializes its job search interface.
 * @param {Element} block The recruitment block element.
 */
export default async function decorate(block) {
  if (block.dataset.recruitmentsInitialized === 'true') return;

  if (!block.parentElement?.classList.contains('recruitments-wrapper')) return;

  block.dataset.recruitmentsInitialized = 'true';
  block.classList.add('recruitments');

  try {
    const dataUrl = getDataUrl(block);
    const controls = createSearchControls(block);

    const {
      instanceId,
      searchInput,
      toggleButton,
      chevron,
      filterRow,
      filterControls,
      searchHub,
    } = controls;

    const board = document.createElement('div');
    board.className = 'jobs-board';

    board.innerHTML = `
      <aside class="jobs-sidebar">
        <nav class="jobs-categories" aria-label="Job categories"></nav>
      </aside>
      <section class="jobs-content" aria-label="Job openings">
        <div class="jobs-list"></div>
        <div class="jobs-empty" hidden>
          <div class="jobs-empty-icon">${getIcon('search')}</div>
          <h3>No matching roles found</h3>
          <p>Try changing your search or filters.</p>
          <button type="button" class="jobs-reset-button">Reset filters</button>
        </div>
        <p class="jobs-error" hidden>Unable to load jobs. Please try again later.</p>
      </section>
    `;

    block.append(board);

    const categoriesEl = board.querySelector('.jobs-categories');
    const listEl = board.querySelector('.jobs-list');
    const emptyEl = board.querySelector('.jobs-empty');
    const errorEl = board.querySelector('.jobs-error');

    let allJobs = [];
    let activeJobs = [];
    let descriptions = [];
    let selectedCategory = '';

    const populateFilters = () => {
      FILTERS.forEach((config) => {
        const select = filterControls[config.key];
        populateSelect(
          select,
          uniqueValues(allJobs, config.field),
          config.defaultLabel,
        );
        syncFilterDropdown(select, true);
      });
    };

    const renderCategories = () => {
      const categories = uniqueValues(allJobs, FIELDS.category);

      categoriesEl.innerHTML = `
        <button
          type="button"
          class="jobs-category${selectedCategory === '' ? ' is-active' : ''}"
          data-category=""
          aria-pressed="${selectedCategory === ''}"
        >
          <span class="jobs-category-name">All Categories</span>
          <span class="jobs-category-count">${activeJobs.length}</span>
        </button>
        ${categories.map((category) => {
    const count = activeJobs.filter(
      (job) => normalize(getValue(job, FIELDS.category)) === normalize(category),
    ).length;

    const isActive = normalize(selectedCategory) === normalize(category);

    return `
            <button
              type="button"
              id="${getCategoryAnchorId(category)}"
              class="jobs-category${isActive ? ' is-active' : ''}"
              data-category="${escapeHTML(category)}"
              aria-pressed="${isActive}"
            >
              ${getCategoryIcon(category, 'jobs-category-icon')}
              <span class="jobs-category-name">${escapeHTML(category)}</span>
              <span class="jobs-category-count">${count}</span>
            </button>
          `;
  }).join('')}
      `;
    };

    const getFilteredJobs = () => {
      const keyword = normalize(searchInput.value);
      const selectedLocation = filterControls.location.value;
      const selectedMode = filterControls.mode.value;
      const selectedType = filterControls.type.value;
      const selectedFilterCategory = filterControls.category.value;

      const category = selectedFilterCategory || selectedCategory;

      return activeJobs.filter((job) => {
        const searchableText = [
          getValue(job, FIELDS.title),
          getValue(job, FIELDS.category),
          getValue(job, FIELDS.expertise),
          getValue(job, FIELDS.description),
          getValue(job, FIELDS.skills),
          getValue(job, FIELDS.location),
          getValue(job, FIELDS.mode),
          getValue(job, FIELDS.type),
          getValue(job, FIELDS.experience),
        ].join(' ').toLowerCase();

        return (
          (!keyword || searchableText.includes(keyword))
          && (
            !category
            || normalize(getValue(job, FIELDS.category)) === normalize(category)
          )
          && (
            !selectedLocation
            || normalize(getValue(job, FIELDS.location)) === normalize(selectedLocation)
          )
          && (
            !selectedMode
            || normalize(getValue(job, FIELDS.mode)) === normalize(selectedMode)
          )
          && (
            !selectedType
            || normalize(getValue(job, FIELDS.type)) === normalize(selectedType)
          )
        );
      });
    };

    const renderJobs = () => {
      const results = getFilteredJobs();

      listEl.innerHTML = results.map(createJobCard).join('');
      listEl.hidden = results.length === 0;
      emptyEl.hidden = results.length > 0;
    };

    const renderActiveFilters = () => {
      let container = block.querySelector('.jobs-active-filters');

      if (!container) {
        container = document.createElement('div');
        container.className = 'jobs-active-filters';
        searchHub.after(container);
      }

      const active = [];

      if (searchInput.value.trim()) {
        active.push({
          key: 'keyword',
          label: 'Keyword',
          value: searchInput.value.trim(),
        });
      }

      FILTERS.forEach((config) => {
        const { value } = filterControls[config.key];
        if (value) {
          active.push({
            key: config.key,
            label: config.label,
            value,
          });
        }
      });

      if (selectedCategory && !filterControls.category.value) {
        active.push({
          key: 'sidebar-category',
          label: 'Category',
          value: selectedCategory,
        });
      }

      container.innerHTML = active.length ? `
        <span class="jobs-active-label">Active filters:</span>
        <div class="jobs-active-chip-list">
          ${active.map((item) => `
            <span class="jobs-filter-chip">
              <span>${escapeHTML(item.label)}:</span>
              <strong>${escapeHTML(item.value)}</strong>
              <button
                type="button"
                data-remove-filter="${escapeHTML(item.key)}"
                aria-label="Remove ${escapeHTML(item.label)} filter"
              >×</button>
            </span>
          `).join('')}
        </div>
        <button type="button" class="jobs-clear-filters">Clear all</button>
      ` : '';

      container.hidden = active.length === 0;
    };

    const updateResults = () => {
      renderCategories();
      renderJobs();
      renderActiveFilters();
    };

    const clearFilters = () => {
      searchInput.value = '';
      Object.values(filterControls).forEach((select) => {
        select.value = '';
        syncFilterDropdown(select);
      });
      selectedCategory = '';
      setCategoryHash('');
      updateResults();
    };

    const showApplyError = () => {
      errorEl.hidden = false;
      errorEl.textContent = 'Unable to open the application link. Please try again later.';
    };

    const applyForJob = (job) => {
      const link = getValue(job, FIELDS.applyLink);
      if (!link) return;

      try {
        const url = new URL(link, window.location.origin);
        if (!['https:', 'http:'].includes(url.protocol)) {
          showApplyError();
          return;
        }
        window.open(url.href, '_blank', 'noopener,noreferrer');
      } catch (error) {
        block.dataset.recruitmentsApplyError = error.message;
        showApplyError();
      }
    };

    const openJobModal = (jobId, trigger) => {
      const job = activeJobs.find(
        (item) => getValue(item, FIELDS.id) === jobId,
      );

      const detail = descriptions.find(
        (item) => getValue(item, 'Id') === jobId,
      );

      if (!job) return;

      const location = getValue(job, FIELDS.location);
      const mode = getValue(job, FIELDS.mode);
      const type = getValue(job, FIELDS.type);
      const experience = getValue(job, FIELDS.experience);
      const vacancies = getValue(job, FIELDS.vacancies);

      document.querySelector('.job-modal-backdrop')?.remove();

      const modal = document.createElement('div');
      modal.className = 'job-modal-backdrop';
      const titleId = `${instanceId}-job-modal-title`;

      modal.innerHTML = `
        <div class="job-modal" role="dialog" aria-modal="true" aria-labelledby="${titleId}" tabindex="-1">
          <div class="job-modal-header">
            <div class="job-modal-heading">
              <div class="job-modal-icon">${getIcon(getValue(job, FIELDS.category))}</div>
              <div>
                <h2 id="${titleId}">${escapeHTML(getValue(job, FIELDS.title))}</h2>
                <p>${escapeHTML(getValue(job, FIELDS.expertise))}</p>
              </div>
            </div>
            <button type="button" class="job-modal-close" aria-label="Close dialog">×</button>
            <div class="job-modal-meta">
              ${location ? `<span>${getIcon('location')}${escapeHTML(location)}</span>` : ''}
              ${type ? `<span>${getIcon('work')}${escapeHTML(type)}</span>` : ''}
              ${mode ? `<span>${getIcon('schedule')}${escapeHTML(mode)}</span>` : ''}
              ${experience ? `<span>${getIcon('experience')}${escapeHTML(experience)}</span>` : ''}
              ${vacancies ? `<span class="job-vacancies">${getIcon('group')}${escapeHTML(vacancies)} vacancies</span>` : ''}
            </div>
          </div>
          <div class="job-modal-body">
            <section>
              <h3>About the Role</h3>
              <p>${escapeHTML(getValue(detail, 'About the Role') || getValue(job, FIELDS.description) || 'No information available.')}</p>
            </section>
            <section>
              <h3>Key Responsibilities</h3>
              ${createList(getValue(detail, 'Key Responsibilities'))}
            </section>
            <section>
              <h3>Required Qualifications</h3>
              ${createList(getValue(detail, 'Required Qualifications'))}
            </section>
            <section>
              <h3>Skills</h3>
              ${createSkills(getValue(detail, 'Skills') || getValue(job, FIELDS.skills))}
            </section>
          </div>
          <div class="job-modal-footer">
            <button type="button" class="job-modal-close-button">Close</button>
            <button type="button" class="job-modal-apply">Apply for this job</button>
          </div>
        </div>
      `;

      document.body.append(modal);

      requestAnimationFrame(() => modal.classList.add('is-visible'));

      let closed = false;
      let closeTimer;
      let removed = false;
      let finishClose;

      const onModalKeydown = (event) => {
        if (event.key === 'Escape') {
          modal.querySelector('.job-modal-close')?.click();
          return;
        }

        if (event.key !== 'Tab') return;

        const focusable = [...modal.querySelectorAll(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        )];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (!first) {
          event.preventDefault();
          modal.focus();
        } else if (!modal.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };

      const onCloseTransitionEnd = (event) => {
        if (event.target === modal && event.propertyName === 'opacity') {
          finishClose();
        }
      };

      finishClose = () => {
        if (removed) return;
        removed = true;
        window.clearTimeout(closeTimer);
        modal.removeEventListener('transitionend', onCloseTransitionEnd);
        modal.remove();
        document.removeEventListener('keydown', onModalKeydown);
        trigger?.focus();
      };

      const closeModal = () => {
        if (closed) return;
        closed = true;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          finishClose();
          return;
        }

        modal.classList.remove('is-visible');
        modal.classList.add('is-closing');
        modal.addEventListener('transitionend', onCloseTransitionEnd);
        closeTimer = window.setTimeout(finishClose, 350);
      };

      modal.querySelectorAll('.job-modal-close, .job-modal-close-button')
        .forEach((button) => button.addEventListener('click', closeModal));

      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeModal();
      });

      modal.querySelector('.job-modal-apply').addEventListener('click', () => {
        applyForJob(job);
      });

      document.addEventListener('keydown', onModalKeydown);
      modal.querySelector('.job-modal-close').focus();
    };

    toggleButton.addEventListener('click', () => {
      const expanded = toggleButton.getAttribute('aria-expanded') === 'true';

      toggleButton.setAttribute('aria-expanded', String(!expanded));
      filterRow.hidden = expanded;
      chevron.classList.toggle('is-open', !expanded);
      filterRow.classList.toggle('is-open', !expanded);
    });

    searchInput.addEventListener('input', updateResults);

    Object.values(filterControls).forEach((select) => {
      select.addEventListener('change', () => {
        if (select === filterControls.category) {
          selectedCategory = '';
          setCategoryHash('');
        }
        updateResults();
      });
    });

    categoriesEl.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category]');
      if (!button) return;

      selectedCategory = button.dataset.category;
      filterControls.category.value = '';
      syncFilterDropdown(filterControls.category);
      setCategoryHash(selectedCategory);
      updateResults();
    });

    block.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-remove-filter]');
      const clearButton = event.target.closest('.jobs-clear-filters, .jobs-reset-button');
      const viewButton = event.target.closest('[data-view-jd]');
      const applyButton = event.target.closest('[data-apply-job]');

      if (removeButton) {
        const key = removeButton.dataset.removeFilter;

        if (key === 'keyword') {
          searchInput.value = '';
        } else if (key === 'sidebar-category') {
          selectedCategory = '';
          setCategoryHash('');
        } else if (filterControls[key]) {
          filterControls[key].value = '';
          syncFilterDropdown(filterControls[key]);
        }

        updateResults();
      }

      if (clearButton) clearFilters();

      if (viewButton) {
        openJobModal(viewButton.dataset.viewJd, viewButton);
      }

      if (applyButton) {
        const job = activeJobs.find(
          (item) => getValue(item, FIELDS.id) === applyButton.dataset.applyJob,
        );
        if (job) applyForJob(job);
      }
    });

    const response = await fetch(dataUrl, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Recruitments JSON request failed: ${response.status}`);
    }

    const result = await response.json();

    if (!Array.isArray(result.jd?.data)) {
      throw new Error('The JSON response does not contain jd.data.');
    }

    allJobs = result.jd.data.filter((job) => getValue(job, FIELDS.category));

    activeJobs = allJobs.filter((job) => (
      getValue(job, FIELDS.id)
      && getValue(job, FIELDS.title)
      && normalize(getValue(job, FIELDS.status)) === 'active'
    ));

    descriptions = Array.isArray(result['jd-full-description']?.data)
      ? result['jd-full-description'].data
      : [];

    const categories = uniqueValues(allJobs, FIELDS.category);
    selectedCategory = getCategoryFromHash(categories);
    const initialJob = getJobFromHash(activeJobs);
    populateFilters();
    updateResults();

    const scrollToSelectedCategory = () => {
      if (!selectedCategory) return;
      const categoryButton = categoriesEl.querySelector(`#${getCategoryAnchorId(selectedCategory)}`);
      categoryButton?.scrollIntoView({ block: 'nearest' });
    };

    const scrollToJob = (job) => {
      if (!job) return;
      const jobId = getValue(job, FIELDS.id).toLowerCase();
      const jobCard = [...listEl.querySelectorAll('.job-card')]
        .find((card) => card.dataset.jobId.toLowerCase() === jobId);
      jobCard?.scrollIntoView({ block: 'start' });
    };

    scrollToSelectedCategory();
    scrollToJob(initialJob);
    window.addEventListener('hashchange', () => {
      const categoryFromHash = getCategoryFromHash(categories);
      const jobFromHash = getJobFromHash(activeJobs);
      if (!categoryFromHash && !jobFromHash && window.location.hash) return;

      if (jobFromHash) {
        searchInput.value = '';
        Object.values(filterControls).forEach((select) => {
          select.value = '';
          syncFilterDropdown(select);
        });
        selectedCategory = '';
      } else {
        selectedCategory = categoryFromHash;
        filterControls.category.value = '';
        syncFilterDropdown(filterControls.category);
      }

      updateResults();
      scrollToSelectedCategory();
      scrollToJob(jobFromHash);
    });
  } catch (error) {
    const list = block.querySelector('.jobs-list');
    const empty = block.querySelector('.jobs-empty');
    const errorMessage = block.querySelector('.jobs-error');

    if (list) list.hidden = true;
    if (empty) empty.hidden = true;
    if (errorMessage) {
      errorMessage.hidden = false;
      errorMessage.textContent = 'Unable to load job openings. Please try again later.';
    }

    block.dataset.recruitmentsError = error.message || 'Recruitments initialization failed';
  }
}
