// Reopening a plain page URL starts at the top; explicit section links keep their target.
if (!location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.scrollRestoration = 'manual';
  window.addEventListener('pageshow', () => {
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      history.scrollRestoration = 'auto';
    });
  }, { once: true });
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const animationObserver = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    target.dataset.visible = String(isIntersecting);
    updateAnimation(target);
  }
});

function updateAnimation(video) {
  if (reducedMotion.matches || video.dataset.visible !== 'true') {
    video.pause();
    return;
  }

  if (!video.hasAttribute('src')) video.src = video.dataset.src;
  video.play().catch(() => {});
}

function animatedFigure(asset, picture, alt) {
  const media = document.createElement('div');
  media.className = 'case-animation';
  const video = document.createElement('video');
  video.width = asset.width;
  video.height = asset.height;
  video.dataset.src = asset.video;
  video.preload = 'none';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('aria-label', alt);
  video.addEventListener('playing', () => video.classList.add('is-playing'));
  video.addEventListener('error', () => video.classList.remove('is-playing'));
  reducedMotion.addEventListener('change', () => {
    updateAnimation(video);
  });
  media.append(picture, video);
  animationObserver.observe(video);
  return media;
}

function imageFigure(asset, alt, eager = false) {
  const picture = document.createElement('picture');

  if (asset.still) {
    const still = document.createElement('source');
    still.media = '(prefers-reduced-motion: reduce)';
    still.srcset = asset.still;
    picture.append(still);
  }

  const image = document.createElement('img');
  image.alt = alt;
  image.loading = eager ? 'eager' : 'lazy';
  image.decoding = 'async';
  image.width = asset.width;
  image.height = asset.height;
  if (asset.srcset) image.srcset = asset.srcset;
  if (asset.fallback) {
    image.addEventListener('error', () => {
      image.src = asset.fallback;
    }, { once: true });
  }
  image.src = asset.src;
  picture.append(image);
  return asset.video ? animatedFigure(asset, picture, alt) : picture;
}

function appendProjectCopy(container, text, tag = 'p') {
  const element = document.createElement(tag);
  element.textContent = text.ru;
  element.dataset.en = text.en;
  container.append(element);
}

function createProjectCard(slug, project, index) {
  const article = document.createElement('article');
  article.className = 'project';

  const link = document.createElement('a');
  link.className = 'project-link';
  link.href = '/project.html?project=' + encodeURIComponent(slug);

  const cover = document.createElement('div');
  cover.className = 'project-images';
  cover.append(imageFigure(project.cover, '', index < 2));

  const caption = document.createElement('div');
  caption.className = 'project-caption';

  const title = document.createElement('h3');
  title.textContent = project.title;
  title.dataset.en = project.titleEn;

  const category = document.createElement('p');
  category.textContent = project.category;
  category.dataset.en = project.categoryEn;

  caption.append(title, category);
  link.append(cover, caption);
  article.append(link);
  return article;
}

const projects = document.querySelector('.projects');
const catalogHeading = document.getElementById('works-title');

function updateCatalogHeading() {
  const activeFilter = document.querySelector('.filters [data-filter][aria-pressed="true"]');
  if (catalogHeading && activeFilter) catalogHeading.textContent = activeFilter.textContent;
}

if (projects) {
  const catalog = Object.entries(portfolio).map(([slug, project], index) => ({
    card: createProjectCard(slug, project, index),
    filters: project.filters,
    widthWeight: Math.sqrt(project.cover.width / project.cover.height),
  }));
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const empty = document.querySelector('.empty');

  function selectFilter(filter) {
    const visible = filter === 'all' ? catalog : catalog.filter(project => project.filters.includes(filter));
    const rows = document.createDocumentFragment();
    for (const button of filterButtons) button.setAttribute('aria-pressed', button.dataset.filter === filter);
    updateCatalogHeading();
    for (let index = 0; index < visible.length; index += 2) {
      const [first, second] = visible.slice(index, index + 2);
      const row = document.createElement('div');
      row.className = 'project-row';
      row.append(first.card);
      if (second) {
        // Square-root weights give the covers similar areas without changing their proportions.
        const firstShare = first.widthWeight / (first.widthWeight + second.widthWeight);
        const width = Math.max(.43, Math.min(.57, firstShare));
        row.style.setProperty('--first-track', width + 'fr');
        row.style.setProperty('--second-track', (1 - width) + 'fr');
        row.append(second.card);
      }
      rows.append(row);
    }
    projects.replaceChildren(rows);
    empty.hidden = visible.length > 0;
  }

  for (const button of filterButtons) {
    button.addEventListener('click', () => selectFilter(button.dataset.filter));
  }
  selectFilter('all');

  const navigationLinks = document.querySelectorAll('.navigation a');
  function updateCurrentSection() {
    const hash = location.hash;
    const section = hash === '#contact' || hash === '#social-media' ? '/contacts.html' : '/';
    for (const link of navigationLinks) {
      if (link.getAttribute('href') === section) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  updateCurrentSection();
  window.addEventListener('hashchange', updateCurrentSection);

  const more = document.querySelector('.filter-more');
  more.addEventListener('click', () => {
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', expanded);
    more.closest('.filters').classList.toggle('is-expanded', expanded);
  });
}

const caseGallery = document.querySelector('.case-gallery');
if (caseGallery) {
  const slug = new URLSearchParams(location.search).get('project');
  const project = Object.hasOwn(portfolio, slug) ? portfolio[slug] : null;
  const title = document.querySelector('.case-title');
  const description = document.querySelector('.case-description');

  if (project) {
    title.textContent = project.caseTitle ?? project.title;
    title.dataset.en = project.caseTitle ?? project.titleEn;
    document.title = title.textContent + ' — Kadwaay';
    for (const copy of project.description) appendProjectCopy(description, copy);
    if (project.logoIdea) {
      appendProjectCopy(description, project.logoIdea.heading, 'h2');
      for (const copy of project.logoIdea.copy) appendProjectCopy(description, copy);
    }
    let frameNumber = 0;
    for (const entry of project.gallery) {
      let row = caseGallery;
      let frames = [entry];
      if (Array.isArray(entry)) {
        row = document.createElement('div');
        row.className = 'case-pair';
        frames = entry;
      }
      for (const image of frames) {
        frameNumber += 1;
        row.append(imageFigure(image, image.alt ?? project.title + ' · ' + frameNumber, frameNumber === 1));
      }
      if (row !== caseGallery) caseGallery.append(row);
    }
  } else {
    title.textContent = 'Проект не найден';
    title.dataset.en = 'Project not found';
    description.hidden = true;
    caseGallery.hidden = true;
  }
}

const menu = document.querySelector('.menu-toggle');
const menuLinks = document.getElementById(menu.getAttribute('aria-controls'));

const copyEmail = document.getElementById('copy-contact-email');
const emailStatus = document.getElementById('contact-email-status');
let emailStatusTimer;
if (copyEmail && emailStatus) {
  copyEmail.addEventListener('click', async () => {
    const address = copyEmail.textContent.trim();
    let copied = false;
    try {
      await navigator.clipboard.writeText(address);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = address;
      field.readOnly = true;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        field.remove();
        copyEmail.focus({ preventScroll: true });
      }
    }
    const english = document.documentElement.lang === 'en';
    emailStatus.textContent = copied
      ? (english ? 'Copied' : 'Скопировано')
      : (english ? 'Could not copy' : 'Не удалось скопировать');
    clearTimeout(emailStatusTimer);
    emailStatus.classList.add('is-visible');
    emailStatusTimer = setTimeout(() => {
      emailStatus.classList.remove('is-visible');
      emailStatusTimer = setTimeout(() => { emailStatus.textContent = ''; }, 250);
    }, 1600);
  });
}

const footerLinks = document.querySelector('.footer-links');
const messengers = footerLinks?.querySelector('.footer-messengers');
if (messengers) {
  const firstPlatform = footerLinks.firstElementChild;
  const wordmark = footerLinks.querySelector('.footer-wordmark');
  const mobileFooter = matchMedia('(max-width: 760px)');
  function placeMessengerLinks(event) {
    const before = event.matches ? firstPlatform : wordmark;
    footerLinks.insertBefore(messengers, before);
  }
  if (mobileFooter.matches) placeMessengerLinks(mobileFooter);
  mobileFooter.addEventListener('change', placeMessengerLinks);
}

function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menuLinks.hidden = !open;
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
for (const link of menuLinks.querySelectorAll('a')) link.addEventListener('click', () => setMenu(false));
document.addEventListener('click', event => {
  if (!menuLinks.hidden && !menu.contains(event.target) && !menuLinks.contains(event.target)) {
    setMenu(false);
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const translations = [...document.querySelectorAll('[data-en]')].map(node => ({node, ru: node.textContent, en: node.dataset.en}));
const accessibleLabels = [...document.querySelectorAll('[data-label-en]')].map(node => ({node, ru: node.getAttribute('aria-label'), en: node.dataset.labelEn}));
const languageButtons = [...document.querySelectorAll('[data-language]')];

// Keep function words and short introductory phrases with the word that follows.
const leadingWords = {
  ru: /(?<![\p{L}\p{N}-])(может,|кажется,|например,|пожалуй,|котор(?:ая|ое|ой|ом|ому|ую|ые|ый|ым|ыми|ых|ого)|а|без|близ|будто|в|вдоль|ведь|вместо|во|вокруг|вопреки|вроде|да|для|до|если|за|и|ибо|из|или|к|как|ко|кроме|либо|меж|между|мимо|на|над|не|ни|но|о|об|обо|около|от|ото|перед|по|под|подо|пока|после|при|про|против|ради|с|сверх|сквозь|со|среди|так|у|хоть|чем|через|чрез|что|чтоб|чтобы|я|ты|мы|вы|он|она|они|оно)[ \t\r\n]+(?=[«„“"'(]*[\p{L}\p{N}])/giu,
  en: /(?<![\p{L}\p{N}'’-])(a|about|above|across|after|an|and|around|as|at|before|below|between|but|by|despite|during|for|from|if|in|into|like|near|nor|of|on|onto|or|over|per|since|so|than|that|the|though|through|to|under|until|upon|via|when|with|within|without|yet)[ \t\r\n]+(?=[“"'(]*[\p{L}\p{N}])/giu,
};
// Russian enclitic particles such as «ли» stay with the preceding word.
const followingParticles = /(?<=[\p{L}\p{N}»”")])[ \t\r\n]+(?=(?:бы|б|же|ж|ли|ль)(?![\p{L}\p{N}-]))/giu;

// Bind meaningful phrases, including words that can wrap normally elsewhere.
const fixedPhrases = {
  ru: /(?<![\p{L}\p{N}-])(?:своего рода|до сих пор|тем не менее|на самом деле|в то же время|во всяком случае|в конце концов|всем и вся|и так далее|и тому подобное|т\. *д\.|т\. *п\.)(?![\p{L}\p{N}-])/giu,
  en: /(?<![\p{L}\p{N}-])(?:a kind of|on my own|along the way|at the same time|and so on)(?![\p{L}\p{N}-])/giu,
};

function keepShortWordsTogether(text, language) {
  const phrases = text.replace(fixedPhrases[language], phrase => phrase.replaceAll(' ', '\u00a0'));
  const copy = language === 'ru' ? phrases.replace(followingParticles, '\u00a0') : phrases;
  return copy.replace(leadingWords[language], '$1\u00a0');
}

function setLanguage(language) {
  if (emailStatus) {
    clearTimeout(emailStatusTimer);
    emailStatus.classList.remove('is-visible');
    emailStatus.textContent = '';
  }
  document.documentElement.lang = language;
  for (const term of translations) term.node.textContent = keepShortWordsTogether(term[language], language);
  updateCatalogHeading();
  for (const term of accessibleLabels) term.node.setAttribute('aria-label', term[language]);
  for (const option of languageButtons) option.setAttribute('aria-pressed', option.dataset.language === language);
}

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    const language = button.dataset.language;
    localStorage.setItem('kadwaay-language', language);
    setLanguage(language);
  });
}

setLanguage(localStorage.getItem('kadwaay-language') === 'en' ? 'en' : 'ru');
