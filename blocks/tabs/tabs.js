// eslint-disable-next-line import/no-unresolved
import { toClassName } from '../../scripts/aem.js';

let tabsInstanceCount = 0;

export default async function decorate(block) {
  tabsInstanceCount += 1;
  // build tablist
  const tablist = document.createElement('div');
  tablist.className = 'tabs-list';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-orientation', 'horizontal');

  // decorate tabs and tabpanels
  const tabs = [...block.children].map((child) => child.firstElementChild);
  tabs.forEach((tab, i) => {
    const id = `${tabsInstanceCount}-${toClassName(tab.textContent)}`;

    // decorate tabpanel
    const tabpanel = block.children[i];
    tabpanel.className = 'tabs-panel';
    tabpanel.id = `tabpanel-${id}`;
    tabpanel.setAttribute('aria-hidden', !!i);
    tabpanel.setAttribute('aria-labelledby', `tab-${id}`);
    tabpanel.setAttribute('role', 'tabpanel');
    tabpanel.setAttribute('tabindex', '0');

    // build tab button
    const button = document.createElement('button');
    button.className = 'tabs-tab';
    button.id = `tab-${id}`;
    button.innerHTML = tab.innerHTML;
    button.setAttribute('aria-controls', `tabpanel-${id}`);
    button.setAttribute('aria-selected', !i);
    button.setAttribute('role', 'tab');
    button.setAttribute('type', 'button');
    button.setAttribute('tabindex', i === 0 ? '0' : '-1');
    button.addEventListener('click', () => {
      tablist.querySelectorAll('[role=tab]').forEach((tabButton) => {
        const isSelected = tabButton === button;
        tabButton.setAttribute('aria-selected', isSelected);
        tabButton.setAttribute('tabindex', isSelected ? '0' : '-1');
      });
      block.querySelectorAll('[role=tabpanel]').forEach((panel) => {
        panel.setAttribute('aria-hidden', panel !== tabpanel);
      });
    });
    tablist.append(button);
    tab.remove();
  });

  tablist.addEventListener('keydown', (event) => {
    const buttons = [...tablist.querySelectorAll('[role=tab]')];
    const currentIndex = buttons.indexOf(event.target);
    if (currentIndex < 0) return;

    let nextIndex;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (currentIndex + 1) % buttons.length;
        break;
      case 'ArrowLeft':
        nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = buttons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    buttons[nextIndex].focus();
    buttons[nextIndex].click();
  });

  block.prepend(tablist);
}
