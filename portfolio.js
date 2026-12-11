const menu = document.getElementById('navigation-menu');
menu.addEventListener('click', event => {
  if (event.target.closest('a')) menu.hidePopover();
});

const library = document.querySelector('.library-toolbar');
const filters = [...library.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.library-card')];
const count = document.getElementById('library-count');
library.hidden = false;
library.addEventListener('click', event => {
  const selected = event.target.closest('button[data-filter]');
  if (!selected) return;
  for (const button of filters) button.setAttribute('aria-pressed', String(button === selected));
  for (const card of cards) {
    card.hidden = selected.dataset.filter !== 'all' && card.dataset.group !== selected.dataset.filter;
  }
  count.textContent = cards.filter(card => !card.hidden).length + ' 个项目';
});

const demos = {
  service: {title: '电商客服 Agent', url: 'https://udify.app/chatbot/JWC9uOgnAUEpsRsX'},
  health: {title: '衡记', url: 'https://rains1485.github.io/hengji/'},
};
const windowElement = document.getElementById('live-window');
const frame = document.getElementById('live-frame');
const heading = document.getElementById('live-window-title');
for (const button of document.querySelectorAll('[data-launch]')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const demo = demos[button.dataset.launch];
    heading.textContent = demo.title;
    frame.title = demo.title + '现场体验';
    frame.src = demo.url;
    windowElement.showModal();
  });
}
windowElement.addEventListener('close', () => frame.removeAttribute('src'));

for (const diagram of document.querySelectorAll('[data-diagram]')) {
  const detail = diagram.querySelector('.diagram-detail');
  diagram.addEventListener('click', event => {
    const node = event.target.closest('button[data-diagram-detail]');
    if (!node) return;
    for (const button of diagram.querySelectorAll('button[data-diagram-detail]')) {
      button.setAttribute('aria-pressed', String(button === node));
    }
    detail.textContent = node.dataset.diagramDetail;
  });
}
