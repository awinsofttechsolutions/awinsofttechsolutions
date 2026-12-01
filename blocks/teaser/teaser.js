import decorateInlineColors from '../../scripts/utilities/inline-colors.js';

function updateTeaserIcons(block) {
  block.querySelectorAll('img[data-icon-name]').forEach((img) => {
    const { iconName } = img.dataset;

    if (!iconName) return;

    img.src = `/media/icons/${iconName}.png`;
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
  });
}

function finalizeTeaser(block) {
  updateTeaserIcons(block);
  decorateInlineColors(block);
}

function findImageColumn(columns) {
  return columns.find((column) => {
    const picture = column.querySelector('picture');

    if (picture) return true;

    return [...column.querySelectorAll('img')].some(
      (img) => !img.closest('.icon, [data-icon-name]'),
    );
  });
}

function decorateButtons(contentColumn) {
  const buttonList = contentColumn.querySelector(':scope > ul');

  if (!buttonList) return;

  buttonList.classList.add('teaser-buttons');

  [...buttonList.querySelectorAll(':scope > li')].forEach(
    (item, index) => {
      const link = item.querySelector(':scope > a')
        || item.querySelector(':scope > p > a');

      if (!link) return;

      link.classList.add('teaser-button');
      item.classList.add(`teaser-button-item-${index + 1}`);
    },
  );
}

export default function decorate(block) {
  const section = block.closest('.section');

  if (section) {
    const variants = [
      'text-left',
      'text-right',
      'text-center',
      'image-left',
      'image-right',
      'image-center',
      'list-left',
      'list-right',
    ];

    variants.forEach((variant) => {
      if (section.classList.contains(variant)) {
        block.classList.add(variant);
      }
    });
  }

  const rows = [...block.children];

  if (!rows.length) return;

  if (block.classList.contains('text-and-list')) {
    block.classList.add('teaser-list-layout');

    const firstRow = rows[0];
    const columns = [...firstRow.children];

    if (!columns.length) return;

    const mainColumn = columns[0];
    const listContainer = document.createElement('div');

    mainColumn.classList.remove('teaser-image');
    mainColumn.classList.add('teaser-content');

    listContainer.classList.add('teaser-list');

    const listItems = [
      ...columns.slice(1),
      ...rows.slice(1).flatMap((row) => [...row.children]),
    ];

    listItems.forEach((item, index) => {
      item.classList.remove('teaser-image', 'teaser-content');
      item.classList.add('teaser-list-item');
      item.classList.add(`teaser-list-item-${index + 1}`);
      listContainer.append(item);
    });

    firstRow.replaceChildren(mainColumn, listContainer);

    rows.slice(1).forEach((row) => row.remove());

    finalizeTeaser(block);
    return;
  }

  if (block.classList.contains('text-and-image')) {
    block.classList.add('teaser-image-layout');

    const contentRow = rows[0];
    const columns = [...contentRow.children];

    if (!columns.length) return;

    const imageColumn = findImageColumn(columns);

    const contentColumn = columns.find(
      (column) => column !== imageColumn,
    ) || (imageColumn ? null : columns[0]);

    if (imageColumn) {
      imageColumn.classList.add('teaser-image');
    }

    if (contentColumn) {
      contentColumn.classList.add('teaser-content');
      decorateButtons(contentColumn);
    }

    if (!imageColumn) {
      block.classList.add('teaser-no-image');
    } else {
      block.classList.remove('teaser-no-image');
    }

    finalizeTeaser(block);
    return;
  }

  finalizeTeaser(block);
}
