function decorateTechnologyList(list) {
  const technologies = [...list.children]
    .flatMap((item) => item.textContent.split(','))
    .map((technology) => technology.trim())
    .filter(Boolean);

  list.replaceChildren(...technologies.map((technology) => {
    const item = document.createElement('li');
    item.textContent = technology;
    return item;
  }));
}

function updateIcons(block) {
  block.querySelectorAll('img[data-icon-name]').forEach((image) => {
    const { iconName } = image.dataset;
    if (!iconName) return;

    image.src = `/media/icons/${iconName}.png`;
    image.removeAttribute('srcset');
  });
}

function decorateStackRows(rows) {
  rows.forEach((row, index) => {
    const cells = [...row.children];
    if (!cells.length) return;

    if (index === 0) {
      row.classList.add('service-card-stack-intro');
      cells[0].classList.add('service-card-stack-heading');

      const heading = cells[0].querySelector('h4, h3, h2');
      heading?.classList.add('service-card-stack-title');

      const description = cells[0].querySelector('p');
      description?.classList.add('service-card-stack-description');
      return;
    }

    row.classList.add('service-card-stack-row');
    cells.forEach((cell) => {
      cell.classList.add('service-card-stack-category');

      const heading = cell.querySelector('h5, h4, h3');
      heading?.classList.add('service-card-stack-category-title');

      const list = cell.querySelector('ul');
      if (list) {
        list.classList.add('service-card-tech-list');
        decorateTechnologyList(list);
      }
    });
  });
}

export default function decorate(block) {
  if (block.classList.contains('service-card-decorated')) return;

  const rows = [...block.children];

  if (!rows.length) return;

  block.classList.add('service-card');
  updateIcons(block);

  const isOneColumn = block.classList.contains('one-column')
    && !block.classList.contains('two-column');
  if (isOneColumn) {
    block.classList.add('service-card-stack');
    decorateStackRows(rows);
    block.classList.add('service-card-decorated');
    return;
  }

  const mainRow = rows[0];
  const mainCells = [...mainRow.children];

  mainRow.classList.add('service-card-main');

  if (mainCells[0]) {
    mainCells[0].classList.add('service-card-intro');

    const icon = mainCells[0].querySelector('.icon');
    if (icon) {
      icon.classList.add('service-card-icon');
    }

    const category = mainCells[0].querySelector('h5');
    if (category) {
      category.classList.add('service-card-category');
    }

    const iconParagraph = [...mainCells[0].querySelectorAll('p')]
      .find((paragraph) => paragraph.querySelector('.icon'));
    if (
      iconParagraph
      && category
      && !iconParagraph.parentElement.classList.contains('service-card-identity')
    ) {
      const identity = document.createElement('div');
      identity.className = 'service-card-identity';
      iconParagraph.before(identity);
      identity.append(iconParagraph, category);
    }

    const title = mainCells[0].querySelector('h3');
    if (title) {
      title.classList.add('service-card-title');
    }

    const description = [...mainCells[0].querySelectorAll('p')]
      .filter((paragraph) => !paragraph.querySelector('.icon'))
      .pop();
    if (description && !description.querySelector('.icon')) {
      description.classList.add('service-card-description');
    }
  }

  if (mainCells[1]) {
    mainCells[1].classList.add('service-card-capabilities');

    const heading = mainCells[1].querySelector('h5, h4, h3');
    if (heading) {
      heading.classList.add('service-card-section-title');
    }

    const list = mainCells[1].querySelector('ul');
    if (list) {
      list.classList.add('service-card-capability-list');
    }
  }

  const stackRows = rows.slice(1);
  if (!stackRows.length) {
    block.classList.add('service-card-decorated');
    return;
  }

  const stack = document.createElement('div');
  stack.className = 'service-card-stack';
  decorateStackRows(stackRows);
  stackRows.forEach((row) => stack.append(row));
  block.append(stack);
  block.classList.add('service-card-decorated');
}
