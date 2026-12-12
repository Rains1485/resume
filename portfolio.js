const library = document.querySelector('.library-toolbar');
const filters = [...library.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.library-card')];
const count = document.getElementById('library-count');

function filterProjects(group) {
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === group));
  for (const card of cards) {
    card.hidden = group !== 'all' && card.dataset.group !== group;
  }
  count.textContent = cards.filter(card => !card.hidden).length + ' 个项目';
}

library.hidden = false;
library.addEventListener('click', event => {
  const selected = event.target.closest('button[data-filter]');
  if (selected) filterProjects(selected.dataset.filter);
});

for (const popover of document.querySelectorAll('[popover]')) {
  popover.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (cards.includes(target) && target.hidden) filterProjects('all');
    popover.hidePopover();
  });
}
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  if (cards.includes(target) && target.hidden) {
    filterProjects('all');
    target.scrollIntoView();
  }
});

const navigation = [...document.querySelectorAll('.desktop-nav a')];
const sections = navigation.map(link => document.getElementById(link.hash.slice(1)));
let navUpdate = 0;
function updateNavigation() {
  navUpdate = 0;
  let activeSection;
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= 130) activeSection = section;
  }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) activeSection = sections.at(-1);
  for (const [index, link] of navigation.entries()) {
    if (sections[index] === activeSection) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
function scheduleNavigationUpdate() {
  if (!navUpdate) navUpdate = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll', scheduleNavigationUpdate, {passive: true});
window.addEventListener('resize', scheduleNavigationUpdate);
updateNavigation();

const demos = {
  service: {
    embed: 'https://udify.app/chatbot/JWC9uOgnAUEpsRsX',
    guide: '先问「我买的黑色运动鞋发货了吗？」，再回复「第一个」。',
  },
  health: {
    guide: '从「手动记录」录入一个水煮鸡蛋，核对并保存。也可以拍照识别，再修改草稿。',
  },
};
const windowElement = document.getElementById('live-window');
const frame = document.getElementById('live-frame');
const heading = document.getElementById('live-window-title');
const instructions = document.getElementById('live-instructions');
const external = document.getElementById('live-external');
const status = document.getElementById('live-status');
const promptControls = document.getElementById('live-prompts');
const copyStatus = document.getElementById('copy-status');
const orderPrompts = [...document.querySelectorAll('[data-example-prompt]')].map(prompt => prompt.textContent);
let loadingTimer;
for (const button of document.querySelectorAll('[data-launch]')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const demo = demos[button.dataset.launch];
    const card = button.closest('.live-card');
    heading.textContent = card.querySelector('h3').textContent;
    frame.title = heading.textContent + '现场体验';
    frame.allow = button.dataset.launch === 'health' ? 'camera; microphone' : '';
    instructions.textContent = demo.guide;
    external.href = card.querySelector('.demo-external').href;
    promptControls.hidden = button.dataset.launch !== 'service';
    copyStatus.textContent = '';
    status.textContent = '正在加载体验页面…';
    status.hidden = false;
    windowElement.showModal();
    frame.src = demo.embed ?? external.href;
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => {
      status.textContent = '页面加载时间较长，可以在新标签页继续体验。';
    }, 5500);
  });
}
frame.addEventListener('load', () => {
  if (!windowElement.open || !frame.hasAttribute('src')) return;
  clearTimeout(loadingTimer);
  status.hidden = true;
});
windowElement.addEventListener('close', () => {
  clearTimeout(loadingTimer);
  frame.removeAttribute('src');
});
promptControls.addEventListener('click', async event => {
  const button = event.target.closest('button[data-prompt-index]');
  if (!button) return;
  const prompt = orderPrompts[Number(button.dataset.promptIndex)];
  try {
    await navigator.clipboard.writeText(prompt);
    if (windowElement.open && !promptControls.hidden) copyStatus.textContent = '已复制「' + prompt + '」';
  } catch {
    if (windowElement.open && !promptControls.hidden) copyStatus.textContent = '可选中「' + prompt + '」手动复制';
  }
});

for (const diagram of document.querySelectorAll('[data-diagram]')) {
  const detail = diagram.querySelector('.diagram-detail');
  const nodes = [...diagram.querySelectorAll('button[data-diagram-detail]')];
  function selectNode(node) {
    for (const button of nodes) button.setAttribute('aria-pressed', String(button === node));
    detail.textContent = node.dataset.diagramDetail;
  }
  diagram.addEventListener('click', event => {
    const node = event.target.closest('button[data-diagram-detail]');
    if (node) selectNode(node);
  });

  const canvas = diagram.querySelector('.flow-canvas');
  if (!canvas) continue;

  const viewport = canvas.parentElement;
  const routes = diagram.querySelector('.flow-routes');
  const byStep = new Map(nodes.map(node => [node.dataset.step, node]));
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const wires = document.createElementNS(svgNamespace, 'svg');
  wires.setAttribute('class', 'flow-wires');
  wires.setAttribute('aria-hidden', 'true');
  canvas.prepend(wires);
  const edges = nodes.filter(node => node.dataset.from).map(to => {
    const path = document.createElementNS(svgNamespace, 'path');
    path.setAttribute('class', 'flow-wire');
    wires.append(path);
    return {from: byStep.get(to.dataset.from), to, path};
  });

  function positionWires() {
    const bounds = canvas.getBoundingClientRect();
    viewport.toggleAttribute('data-scrollable', viewport.scrollWidth > viewport.clientWidth);
    for (const {from, to, path} of edges) {
      const start = from.getBoundingClientRect();
      const end = to.getBoundingClientRect();
      const x1 = start.right - bounds.left;
      const x2 = end.left - bounds.left;
      const y1 = start.top + start.height / 2 - bounds.top;
      const y2 = end.top + end.height / 2 - bounds.top;
      const middle = (x1 + x2) / 2;
      path.setAttribute('d', `M ${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`);
    }
  }
  const resizeObserver = new ResizeObserver(positionWires);
  resizeObserver.observe(canvas);
  resizeObserver.observe(viewport);
  for (const node of nodes) resizeObserver.observe(node);

  let dragStart;
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button') || !viewport.hasAttribute('data-scrollable')) return;
    event.preventDefault();
    dragStart = {x: event.clientX, scroll: viewport.scrollLeft};
    viewport.classList.add('is-panning');
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (dragStart) viewport.scrollLeft = dragStart.scroll + dragStart.x - event.clientX;
  });
  canvas.addEventListener('lostpointercapture', () => {
    dragStart = undefined;
    viewport.classList.remove('is-panning');
  });

  routes.hidden = false;
  routes.addEventListener('click', event => {
    const button = event.target.closest('button[data-route]');
    if (!button) return;
    const destination = byStep.get(button.dataset.route);
    const activeSteps = new Set();
    for (let node = destination; node; node = byStep.get(node.dataset.from)) activeSteps.add(node);
    for (const choice of routes.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    for (const node of nodes) node.classList.toggle('is-route', activeSteps.has(node));
    for (const {to, path} of edges) path.classList.toggle('is-route', activeSteps.has(to));
    selectNode(destination ?? nodes[0]);
    viewport.scrollLeft = destination ? viewport.scrollWidth - viewport.clientWidth : 0;
  });
}
