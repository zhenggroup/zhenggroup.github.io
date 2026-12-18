/* Shared behavior for the Zheng Group website. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const content = window.CONCEPT_CONTENT;
  const page = document.body.dataset.page || 'home';
  // Home is already in HTML; navigation and translation need no content catalogue.
  if (!content && page !== 'home') return;
  const theme = document.body.dataset.theme === 'deco' ? 'deco' : 'a2';
  const storagePrefix = theme === 'deco' ? 'deco-lab' : 'sky-lab';
  const readSetting = key => { try { return localStorage.getItem(`${storagePrefix}-${key}`); } catch { return null; } };
  const saveSetting = (key, value) => { try { localStorage.setItem(`${storagePrefix}-${key}`, value); } catch { /* Optional storage. */ } };
  const requestedLanguage = new URLSearchParams(location.search).get('lang');
  let language = ['en','zh'].includes(requestedLanguage) ? requestedLanguage : (readSetting('language') === 'zh' ? 'zh' : 'en');
  let scene = 'double';
  let userPaused = readSetting('paused') === 'true';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motionPaused = () => userPaused || reducedMotion.matches;
  const animatedLogoSource = $('.masthead-brand source');
  const navigation = $('#main-nav');
  const compactHeader = matchMedia('(max-width: 64rem)');
  let expandedGroup = null;
  let groupPinned = false;
  addNavigationGroups();
  // Select the English headline before recording the text used by the language switch.
  const refreshHeroTitle = setupHeroTitle($('#hero-title'));
  const originalText = new Map($$('[data-i18n], [data-zh]').map(el => [el, el.innerHTML]));
  const spacedTextNodes = new Map();
  function restoreChineseSpacing() {
    spacedTextNodes.forEach((original, node) => {
      if (node.isConnected) node.textContent = original;
    });
    spacedTextNodes.clear();
  }
  function applyChineseSpacing() {
    // Use native inter-script spacing when available; thin spaces cover older browsers.
    if (CSS.supports('text-autospace', 'ideograph-alpha ideograph-numeric')) return;
    spacedTextNodes.forEach((_, node) => {
      if (!node.isConnected) spacedTextNodes.delete(node);
    });
    document.querySelectorAll('main p, main li, main dd, main figcaption, .site-footer p').forEach(container => {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const original = node.textContent;
        const spaced = original
          .replace(/([\u3400-\u9fff])(?=[A-Za-z0-9])/g, '$1\u2009')
          .replace(/([A-Za-z0-9])(?=[\u3400-\u9fff])/g, '$1\u2009');
        if (spaced !== original) {
          spacedTextNodes.set(node, original);
          node.textContent = spaced;
        }
      }
    });
  }
  const zh = {
    skip:'跳至正文',
    navResearch:'研究', navPublications:'论文', navPeople:'团队', navNews:'新闻', navResources:'资源', letsTalk:'联系',
    brandSub:'电化学界面与转化实验室', heroInstitution:'广东以色列理工学院', heroLocation:'中国 · 汕头',
    sceneDouble:'双电层', sceneGas:'气泡析出', sceneProbe:'表面探测', conceptAnimation:'定性示意动画',
    positiveIons:'阳离子', negativeIons:'阴离子', speed:'动画速度',
    scienceCaption:'定性示意动画，不代表实验数据或定量模型。',
    empty:'没有匹配的论文，请尝试其他关键词或年份。',
    piName:'郑蔚然 副教授', piRole:'课题组负责人 · 化学系',
    footerLab:'电化学界面与转化实验室 · 广东以色列理工学院', backTop:'返回顶部'
  };
  const pageNames = {
    home:['Home','首页'], research:['Research','研究'], publications:['Publications','论文'],
    team:['Team','团队'], news:['News','新闻'], resources:['Resources','资源'], contact:['Contact','联系'], services:['Services & Consulting','服务与咨询']
  };
  const sceneText = {
    double:{en:'Counterions gather near a charged electrode. This simplified scene illustrates the electrical double layer.',zh:'带电电极附近聚集反离子。此简化场景用于示意双电层。'},
    gas:{en:'Bubbles nucleate at the electrode, grow, and detach into the electrolyte.',zh:'气泡在电极表面成核、长大，随后脱离并进入电解液。'},
    probe:{en:'A scanning probe follows the surface, illustrating local topography measurements with electrochemical atomic force microscopy.',zh:'扫描探针沿表面移动，示意电化学原子力显微镜对局部形貌的测量。'}
  };
  const text = value => typeof value === 'object' && value !== null ? (value[language] || value.en || '') : (value ?? '');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const plain = value => new DOMParser().parseFromString(String(value || ''), 'text/html').body.textContent;
  function inlineHTML(value) {
    const doc = new DOMParser().parseFromString(String(value || ''), 'text/html');
    const allowed = new Set(['B','U','I','EM','STRONG','SUB','SUP']);
    function serialize(node) {
      if (node.nodeType === Node.TEXT_NODE) return escape(node.textContent);
      const children = [...node.childNodes].map(serialize).join('');
      return allowed.has(node.nodeName) ? `<${node.nodeName.toLowerCase()}>${children}</${node.nodeName.toLowerCase()}>` : children;
    }
    return [...doc.body.childNodes].map(serialize).join('');
  }
  const safeURL = value => /^(https:\/\/|(?:img|downloads|assets)\/|[a-z][a-z0-9-]*\.html(?:#|$)|#)/i.test(value || '') ? escape(value) : 'contact.html';
  const external = href => /^https:\/\//.test(href || '') ? ' target="_blank" rel="noopener noreferrer"' : '';
  const svgShell = (body) => `<svg viewBox="0 0 240 135" fill="none" aria-hidden="true">${body}</svg>`;
  const illustrations = [
    svgShell('<path d="M39 17v92h165" stroke="#719b86" stroke-width="1.2"/><path d="M53 94h148" stroke="#b7cec0" stroke-dasharray="3 5"/><rect x="53" y="99" width="147" height="11" rx="4" fill="#aac8b7"/><path d="M67 22v54m45-54v54m45-54v54" stroke="#91b7a1" stroke-dasharray="3 4"/><path class="scan" d="M56 13h128l-27 19H80Z" fill="#d5e7dc" stroke="#83a992"/><g class="ion"><circle cx="74" cy="56" r="9" fill="#8dbca3"/><path d="M70 56h8m-4-4v8" stroke="white"/></g><g class="ion"><circle cx="122" cy="72" r="9" fill="#d2a087"/><path d="M118 72h8" stroke="white"/></g><g class="ion"><circle cx="165" cy="51" r="9" fill="#8dbca3"/><path d="M161 51h8m-4-4v8" stroke="white"/></g><circle cx="98" cy="85" r="5" fill="#b6d1c1"/><circle cx="179" cy="86" r="5" fill="#b6d1c1"/>'),
    svgShell('<path d="m62 75 30-44 43 12 33 42-46 27Z" stroke="#9eb6c6" stroke-width="1.5"/><path d="m92 31 30 81m13-69L62 75m60 37 46-27" stroke="#b3c6d2"/><circle cx="62" cy="75" r="15" fill="#8aaebe"/><circle cx="92" cy="31" r="11" fill="#a8c7d1"/><circle cx="135" cy="43" r="16" fill="#86b0c2"/><circle cx="168" cy="85" r="12" fill="#acc9d5"/><circle cx="122" cy="112" r="13" fill="#799eaf"/><circle cx="96" cy="75" r="12" fill="#cee0e6"/><g class="ion"><circle cx="198" cy="34" r="6" fill="#d3a68d"/><path d="m153 39 26-2" stroke="#c7bfb7" stroke-dasharray="3 4"/></g><path d="M31 45a64 64 0 0 1 99-30m-1-7 3 9-10 1" stroke="#99b3c1"/><path d="M197 96a73 73 0 0 1-42 29" stroke="#99b3c1" stroke-dasharray="3 4"/>'),
    svgShell('<path d="M35 16v98h177" stroke="#a39b85" stroke-width="1.2"/><path d="M42 86h162M42 57h162M42 28h162" stroke="#ded5c4" stroke-dasharray="3 5"/><path d="M43 102C73 102 78 98 94 69s15-47 29-44 13 57 30 65 26 3 52 2" stroke="#54846c" stroke-width="2"/><path d="M43 104c31 0 33-7 55-33s22-28 33-9 24 40 74 34" stroke="#c99579" stroke-width="1.7"/><path d="M43 106c38-1 44-13 64-27s28 3 48 12 32 6 50 7" stroke="#8eaabb" stroke-width="1.5"/><circle class="ion" cx="119" cy="26" r="5" fill="#b8ccb9" stroke="#54846c"/>')
  ];
  let revealObserver;
  function observeReveals() {
    $$('.reveal:not(.visible)').forEach(el => {
      if (motionPaused() || !revealObserver) el.classList.add('visible');
      else revealObserver.observe(el);
    });
  }
  function renderResearch() {
    const grid = $('#research-grid');
    if (!grid) return;
    grid.innerHTML = content.research.map((r,i) => `<article class="research-card reveal" id="${escape(r.id)}"><div class="research-topline"><span>0${i+1}</span></div><div class="research-illustration">${illustrations[i] || ''}</div><h3>${escape(text(r.title))}</h3><p>${escape(text(r.description))}</p><div class="tags">${(r.tags || []).map(tag=>`<span>${escape(tag)}</span>`).join('')}</div><a class="text-link" href="${safeURL('research.html#' + r.href.split('#')[1])}">${language === 'zh' ? '研究详情' : 'Research details'} ↗</a></article>`).join('');
  }
  function publicationCitation(paper, { journalAndYearOnly = false } = {}) {
    const parts = String(paper.journal || '').match(/^(.+?)(,\s*)((?:19|20)\d{2})(\b.*)$/);
    if (!parts) return inlineHTML(paper.journal);
    const source = inlineHTML(parts[1]);
    const journal = paper.type === 'Book Chapter' ? source : `<em>${source}</em>`;
    const journalAndYear = `${journal}${inlineHTML(parts[2])}<strong>${parts[3]}</strong>`;
    return journalAndYearOnly ? journalAndYear : journalAndYear + inlineHTML(parts[4]);
  }
  function renderPublications() {
    const grid = $('#publication-grid');
    if (!grid) return;
    const query = ($('#publication-search')?.value || '').trim().toLocaleLowerCase();
    const year = $('#publication-year')?.value || 'all';
    const type = $('#publication-type')?.value || 'all';
    const selected = content.publications.filter(p => (year === 'all' || String(p.year) === year) && (type === 'all' || typeGroup(p) === type) && plain([p.title,p.authors,p.journal,p.doi].join(' ')).toLocaleLowerCase().includes(query));
    let beforeGTIITShown = false;
    grid.innerHTML = selected.map(p => {
      const doi = p.doi ? 'https://doi.org/' + p.doi.split('/').map(encodeURIComponent).join('/') : '';
      const doiBadge = doi ? `<a class="paper-doi" href="${escape(doi)}" target="_blank" rel="noopener noreferrer" title="${escape(p.doi)}" aria-label="${escape((language === 'zh' ? '打开论文 DOI ' : 'Open DOI ') + p.doi)}"><span class="doi-symbol" aria-hidden="true"><img src="img/doi.svg" alt="" width="18" height="18"></span><span class="doi-value">${escape(p.doi)}</span></a>` : '';
      const number = p.number ?? content.publications.length - content.publications.indexOf(p);
      const typeName = language === 'zh' ? (publicationTypeZh[p.type] || p.type) : p.type?.toLowerCase();
      const typeBadge = p.type ? `<span class="paper-type-badge" title="${language === 'zh' ? '论文类型' : 'Publication type'}"><span class="paper-type-symbol" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 1.5h5.7l3.3 3.3v9.7h-9z M9 1.75v3.5h3.25 M5.9 8h4.2 M5.9 10.7h4.2"/></svg></span><span class="paper-type-value">${escape(typeName)}</span></span>` : '';
      const badgeDoi = p.dimensionsDoi || p.doi;
      const dimensionsBadge = badgeDoi ? `<span class="dimensions-badge-inline" aria-label="Dimensions citations"><span class="__dimensions_badge_embed__" data-doi="${escape(badgeDoi)}" data-style="small_rectangle" data-legend="hover-bottom"></span></span>` : '';
      const legacyAnchor = 'pub-' + (p.anchor || p.doi || p.title).toLowerCase().replace(/<[^>]*>/g,'').replace(/&[a-z0-9#]+;/gi,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
      const eraHeading = Number(number) <= 35 && !beforeGTIITShown
        ? '<h3 class="publication-era-heading" id="before-gtiit">' + (language === 'zh' ? '加入广东以色列理工学院之前' : 'Before GTIIT') + '</h3>' : '';
      if (Number(number) <= 35) beforeGTIITShown = true;
      return `${eraHeading}<article class="publication-card${p.image ? '' : ' no-image'}" id="paper-${number}" aria-labelledby="paper-title-${number}">${p.image ? `<button type="button" class="publication-image toc-open" data-paper-number="${number}" aria-haspopup="dialog" aria-label="${escape((language === 'zh' ? '放大 TOC 图：' : 'Enlarge TOC: ') + plain(p.title))}"><img src="${safeURL(p.image)}" alt="${escape(p.imageAlt || plain(p.title))}" loading="lazy" width="500" height="280"></button>` : ''}<div class="publication-copy" id="${escape(legacyAnchor)}"><span class="publication-number">${number}.</span><h3 id="paper-title-${number}">${inlineHTML(p.title)}</h3><p class="paper-authors">${inlineHTML(p.authors)}</p><p class="paper-citation">${publicationCitation(p)}</p>${p.comments?.length ? `<div class="paper-notes">${p.comments.map(note=>`<p>${escape(note)}</p>`).join('')}</div>` : ''}${p.featuredIn?.length ? `<div class="paper-related">${p.featuredIn.map(link=>`<a href="${safeURL(link.url)}"${external(link.url)}>${escape(link.text)} ↗</a>`).join('')}</div>` : ''}<div class="paper-bottom"><span class="paper-identifiers">${dimensionsBadge}${doiBadge}${typeBadge}</span></div></div></article>`;
    }).join('');
    grid.querySelectorAll('[data-paper-number]').forEach(button=>button.addEventListener('click',()=>{const paper = content.publications.find(p=>String(p.number) === button.dataset.paperNumber);if(paper) openImage({image:paper.image,alt:paper.imageAlt,title:plain(paper.title)});}));
    // Dimensions automatically handles initial load; refresh after filters or language changes.
    window.__dimensions_embed?.addBadges();
    if ($('#empty-state')) $('#empty-state').hidden = selected.length > 0;
    if ($('#publication-count')) $('#publication-count').textContent = language === 'zh' ? `显示 ${selected.length} 篇论文，共 ${content.publications.length} 篇` : `${selected.length} of ${content.publications.length} publications`;
  }
  const publicationTypeZh = {Article:'研究论文','Invited Article':'特邀研究论文',Review:'综述','Invited Review':'特邀综述',Viewpoint:'观点文章',Perspective:'观点文章',Tutorial:'教程','Book Chapter':'书籍章节'};
  const typeGroups = {'Article':'article','Invited Article':'article','Review':'review','Invited Review':'review','Viewpoint':'perspective','Perspective':'perspective','Tutorial':'perspective','Book Chapter':'chapter'};
  const typeLabels = {all:['All types','全部类型'],article:['Articles','研究论文'],review:['Reviews','综述'],perspective:['Perspectives & tutorials','观点与教程'],chapter:['Book chapters','书籍章节']};
  const typeGroup = paper => typeGroups[paper.type] || 'article';
  function populateTypes() {
    const select = $('#publication-type');
    if (!select) return;
    const previous = select.value || 'all';
    const present = new Set(content.publications.map(typeGroup));
    select.innerHTML = Object.keys(typeLabels).filter(key=>key === 'all' || present.has(key)).map(key=>`<option value="${key}">${typeLabels[key][language === 'zh' ? 1 : 0]}</option>`).join('');
    select.value = previous;
    select.setAttribute('aria-label', language === 'zh' ? '按类型筛选论文' : 'Filter publications by type');
  }
  function populateYears() {
    const select = $('#publication-year');
    if (!select) return;
    const previous = select.value || 'all';
    const years = [...new Set(content.publications.map(p => p.year))].sort((a,b) => b-a);
    select.innerHTML = `<option value="all">${language === 'zh' ? '全部年份' : 'All years'}</option>` + years.map(year=>`<option value="${year}">${year}</option>`).join('');
    select.value = previous;
    select.setAttribute('aria-label', language === 'zh' ? '按年份筛选论文' : 'Filter publications by year');
  }
  function renderPeople() {
    for (const [selector,members] of [['#member-portraits',content.lab.members],['#alumni-grid',content.lab.alumni]]) {
      const grid = $(selector);
      if (!grid) continue;
      grid.innerHTML = (members || []).map(m=>`<article class="member-portrait"><div>${m.image ? `<img src="${safeURL(m.image)}" alt="${escape(text(m.name))}" width="260" height="270" loading="lazy">` : ''}</div><strong>${escape(text(m.name))}</strong><span>${escape(text(m.role))}</span></article>`).join('');
    }
  }
  function renderNews() {
    const list = $('#news-list');
    if (!list) return;
    list.innerHTML = content.news.map(n=>`<article class="news-item" id="${escape(n.id || '')}"><time class="news-date" datetime="${escape(n.date)}">${escape(n.date.replaceAll('-','.'))}</time><div class="news-body"><h2>${escape(text(n.title))}</h2><div class="news-story"><div class="news-copy">${String(text(n.body || n.summary)).split(/\n\s*\n/).map(paragraph=>`<p>${escape(paragraph)}</p>`).join('')}${n.links?.length ? `<div class="news-related">${n.links.map(link=>`<a href="${safeURL(link.href)}"${external(link.href)}>${escape(text(link.title))} ↗</a>`).join('')}</div>` : ''}</div>${n.image ? `<img class="news-image" src="${safeURL(n.image)}" alt="${escape(n.imageAlt || text(n.title))}" loading="lazy">` : ''}</div></div></article>`).join('');
  }
  function renderHomeNews() {
    const list = $('#home-news');
    if (!list) return;
    const limit = Number(list.dataset.limit) || 4;
    const news = content.news.filter(item => item.category === 'group')
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
    list.innerHTML = news.map(item => `<li>
      <time class="home-item-meta" datetime="${escape(item.date)}">${escape(item.date.replaceAll('-', '.'))}</time>
      <a class="home-item-title" href="${safeURL('news.html#' + item.id)}">${escape(text(item.title))}</a>
    </li>`).join('');
  }
  function renderHomePublications() {
    const list = $('#home-publications');
    if (!list) return;
    const limit = Number(list.dataset.limit) || 4;
    list.innerHTML = content.publications.slice(0, limit).map((paper, index) => {
      const number = paper.number ?? content.publications.length - index;
      const summary = `
        ${paper.image ? `<img src="${safeURL(paper.image)}" alt="" width="90" height="66" loading="lazy" decoding="async">` : ''}
        <span class="home-paper-copy">
          <span class="home-item-meta">${publicationCitation(paper, { journalAndYearOnly: true })}</span>
          <span class="home-item-title" lang="en">${inlineHTML(paper.title)}</span>
        </span>
      `;
      return paper.doi
        ? `<li><a class="home-paper" href="${safeURL('publications.html#paper-' + number)}">${summary}</a></li>`
        : `<li><span class="home-paper">${summary}</span></li>`;
    }).join('');
  }
  function addResourceJump() {
    const grid = $('#resource-grid');
    if (!grid || !content.resourceGroups?.length) return;
    const nav = document.createElement('nav');
    nav.className = 'resource-jump';
    nav.setAttribute('aria-label', language === 'zh' ? '资源分类' : 'Resource categories');
    nav.innerHTML = content.resourceGroups.map(group=>`<a href="#group-${escape(group.id)}">${escape(text(group.title))}</a>`).join('');
    grid.prepend(nav);
  }
  function renderResources() {
    const grid = $('#resource-grid');
    if (!grid) return;
    const symbols = {code:'{ }',learning:'⌘',video:'▷',tools:'↗'};
    const kinds = {code:['CODE','代码'],learning:['LEARNING','学习'],video:['VIDEO','视频'],tools:['RESOURCES','资源']};
    const renderItem = r=>`<article class="resource-item" id="${escape(r.id || '')}"><h3><a href="${safeURL(r.href)}"${external(r.href)}>${escape(text(r.title))} ↗</a></h3><p>${escape(text(r.description))}</p>${r.details ? `<ul class="resource-details">${(text(r.details) || []).map(detail=>`<li>${escape(detail)}</li>`).join('')}</ul>` : ''}${r.note ? `<p class="resource-note">${escape(text(r.note))}</p>` : ''}${r.links?.length ? `<div class="resource-links">${r.links.map(link=>`<a href="${safeURL(link.href)}"${external(link.href)}>${escape(text(link.title))} ↗</a>`).join('')}</div>` : ''}</article>`;
    if (content.resourceGroups?.length) {
      grid.innerHTML = content.resourceGroups.map(group=>`<section class="resource-group" aria-labelledby="group-${escape(group.id)}"><h2 id="group-${escape(group.id)}">${escape(text(group.title))}</h2>${group.description ? `<p class="resource-group-description">${escape(text(group.description))}</p>` : ''}<div class="resource-items">${content.resources.filter(r=>r.group === group.id).map(renderItem).join('')}</div></section>`).join('');
    } else grid.innerHTML = content.resources.map(renderItem).join('');
  }
  function renderCovers() {
    const grid = $('#cover-grid');
    if (!grid) return;
    const covers = content.covers || [];
    const limit = Number(grid.dataset.limit) || covers.length;
    grid.innerHTML = covers.slice(0,limit).map((c,i)=>`<figure class="cover-card"><button type="button" class="cover-open" data-cover-index="${i}" aria-label="${escape((language === 'zh' ? '放大封面：' : 'Enlarge cover: ') + text(c.title))}" aria-haspopup="dialog"><img src="${safeURL(c.image)}" alt="${escape(c.alt || text(c.title))}" loading="lazy"></button><figcaption class="cover-caption">${escape(text(c.title))}${(c.issue || c.detail) ? `<span>${escape(text(c.issue || c.detail))}</span>` : ''}</figcaption></figure>`).join('');
    grid.querySelectorAll('[data-cover-index]').forEach(button=>button.addEventListener('click',()=>openCover(Number(button.dataset.coverIndex))));
  }
  let coverDialog;
  function openCover(index) {
    const cover = content.covers[index];
    if (cover) openImage(cover);
  }
  function openImage(cover) {
    if (!coverDialog) {
      coverDialog = document.createElement('dialog');
      coverDialog.id = 'cover-dialog';
      coverDialog.className = 'cover-dialog';
      coverDialog.setAttribute('aria-labelledby','cover-dialog-caption');
      coverDialog.innerHTML = '<button type="button" class="cover-dialog-close">×</button><figure><img alt=""><figcaption id="cover-dialog-caption"></figcaption></figure>';
      document.body.append(coverDialog);
      coverDialog.querySelector('button').addEventListener('click',()=>coverDialog.close());
      coverDialog.addEventListener('click',event=>{if(event.target === coverDialog) { const rect = coverDialog.getBoundingClientRect(); if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) coverDialog.close(); }});
      coverDialog.addEventListener('close',()=>document.body.classList.remove('cover-opened'));
    }
    const img = coverDialog.querySelector('img');
    img.src = cover.image;
    img.alt = cover.alt || text(cover.title);
    coverDialog.querySelector('figcaption').textContent = text(cover.title) + ((cover.issue || cover.detail) ? ` · ${text(cover.issue || cover.detail)}` : '');
    coverDialog.querySelector('button').setAttribute('aria-label', language === 'zh' ? '关闭图片' : 'Close image');
    document.body.classList.add('cover-opened');
    coverDialog.showModal();
  }
  const canvas = $('#interface-canvas');
  const animation = canvas && window.InterfaceAnimation ? new window.InterfaceAnimation(canvas,{scene,speed:1,paused:motionPaused(),language}) : null;
  function updateScene() {
    if (!canvas) return;
    $$('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene === scene)));
    if ($('#scene-description')) $('#scene-description').textContent = sceneText[scene][language];
    if ($('#scene-code')) $('#scene-code').textContent = `EC / 0${['double','gas','probe'].indexOf(scene)+1}`;
    if ($('.canvas-legend')) $('.canvas-legend').hidden = scene !== 'double';
    canvas.setAttribute('aria-label',sceneText[scene][language]);
    animation?.setScene(scene);
    animation?.setLanguage(language);
  }
  function setupHeroTitle(heading) {
    const lead = heading?.querySelector('[data-title-lead]');
    if (!lead) return;
    const versions = [
      {lead:'Probing interfaces', opening:'before and after a reaction.', compact:true},
      {lead:'Discovering interfaces', opening:'through snapshots.', compact:false}
    ];
    const version = versions[Math.floor(Math.random() * versions.length)];
    lead.textContent = version.lead;
    const ending = heading.querySelector('em').textContent;
    let played = false;
    let inView = !('IntersectionObserver' in window);
    let observer, finish;

    function refresh() {
      if (language !== 'en' || motionPaused() || document.hidden) {
        finish?.();
        return;
      }
      if (played || !inView) return;
      played = true;
      observer?.disconnect();
      const visual = document.createElement('span');
      visual.className = 'hero-title-typing';
      visual.setAttribute('aria-hidden','true');
      const stem = document.createElement('span');
      const tail = document.createElement('em');
      tail.classList.add('opening-clause');
      tail.classList.toggle('long-clause', version.compact);
      visual.append(stem, document.createElement('br'), tail);
      heading.append(visual);
      heading.classList.add('is-typing');

      let timer;
      finish = () => {
        clearTimeout(timer);
        visual.remove();
        heading.classList.remove('is-typing');
        document.removeEventListener('visibilitychange',refresh);
        finish = null;
      };
      const stages = [
        {node:stem, text:version.lead, delay:0, speed:40},
        {node:tail, text:version.opening, delay:45, speed:39},
        {node:tail, text:'', delay:950, speed:24},
        {node:tail, text:ending, delay:140, speed:47}
      ];
      function play(index) {
        const stage = stages[index];
        if (!stage) { finish(); return; }
        timer = setTimeout(() => {
          stem.classList.toggle('typing-caret',stage.node === stem);
          tail.classList.toggle('typing-caret',stage.node === tail);
          if (stage.text === ending) tail.classList.remove('opening-clause','long-clause');
          const deleting = stage.text.length === 0;
          const word = deleting ? stage.node.textContent : stage.text;
          let length = stage.node.textContent.length;
          function typeCharacter() {
            length += deleting ? -1 : 1;
            stage.node.textContent = word.slice(0,length);
            if (length === stage.text.length) play(index+1);
            else timer = setTimeout(typeCharacter,stage.speed);
          }
          typeCharacter();
        },stage.delay);
      }
      play(0);
    }
    if (!inView) {
      observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        refresh();
      },{threshold:0.25});
      observer.observe(heading);
    }
    document.addEventListener('visibilitychange',refresh);
    return refresh;
  }
  function updateMotion() {
    const paused = motionPaused();
    document.body.classList.toggle('motion-paused',paused);
    document.documentElement.classList.toggle('motion-paused',paused);
    // A paused header displays the complete original wordmark.
    if (animatedLogoSource) animatedLogoSource.media = paused ? 'not all' : 'all';
    const button = $('#motion-toggle');
    if (button) {
      button.setAttribute('aria-pressed',String(paused));
      button.disabled = reducedMotion.matches;
      const label = reducedMotion.matches ? (language === 'zh' ? '已遵循系统的减少动态效果设置' : 'Animations reduced by your system preference') : (paused ? (language === 'zh' ? '播放动画' : 'Play animations') : (language === 'zh' ? '暂停动画' : 'Pause animations'));
      button.setAttribute('aria-label',label);
      button.title = label;
      const symbol = button.querySelector('.pause-symbol');
      if (symbol) symbol.textContent = paused ? '▷' : 'Ⅱ';
    }
    animation?.setPaused(paused);
    refreshHeroTitle?.();
    observeReveals();
  }
  function setLanguage(next) {
    restoreChineseSpacing();
    language = next;
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    originalText.forEach((original,el)=>{el.innerHTML = language === 'zh' ? (el.dataset.zh ?? zh[el.dataset.i18n] ?? original) : original;});
    if ($('#language-toggle')) {
      $('#language-toggle').textContent = language === 'zh' ? 'EN' : '中文';
      $('#language-toggle').setAttribute('aria-label', language === 'zh' ? 'Switch to English' : '切换为中文');
    }
    if ($('#publication-search')) {
      $('#publication-search').placeholder = language === 'zh' ? '搜索标题、作者、期刊或 DOI…' : 'Search title, author, journal or DOI…';
      $('#publication-search').setAttribute('aria-label', language === 'zh' ? '搜索论文' : 'Search publications');
    }
    navigation?.setAttribute('aria-label', language === 'zh' ? '主导航' : 'Main navigation');
    $('.scene-controls')?.setAttribute('aria-label', language === 'zh' ? '选择界面动画场景' : 'Choose an interface scene');
    const name = (pageNames[page] || pageNames.home)[language === 'zh' ? 1 : 0];
    document.title = language === 'zh' ? `${name} · 郑蔚然课题组` : `${name} · The Zheng Group`;
    if (content) {
      populateYears();populateTypes();
      renderResearch();renderPublications();renderPeople();renderNews();renderResources();addResourceJump();renderCovers();renderHomeNews();renderHomePublications();
    }
    if (language === 'zh') applyChineseSpacing();
    updateScene();updateMotion();setMenu(false);observeReveals();
    saveSetting('language',language);
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang',language);
      history.replaceState(null,'',url);
    }
  }
  // Top-level links work as ordinary HTML. Enhance them with shortcuts to existing sections.
  function addNavigationGroups() {
    if (!navigation?.closest('.masthead')) return;
    const sections = {
      'research.html': [
        ['', 'Research overview', '研究概览'],
        ['operando-electrochemistry', 'Operando interfaces', '工况界面分析'],
        ['electrocatalyst-degradation', 'Degradation and stability', '降解与稳定性'],
        ['quantitative-electrochemistry', 'Quantitative electrochemistry', '定量电化学'],
      ],
      'publications.html': [
        ['publication-list-title', 'Publication list', '论文列表'],
        ['covers-title', 'Featured covers', '封面展示'],
      ],
      'team.html': [
        ['pi-title', 'Weiran Zheng', '郑蔚然'],
        ['member-portraits', 'Current members', '在组成员'],
        ['alumni-grid', 'Previous members', '往届成员'],
      ],
      'resources.html': (content?.resourceGroups || []).map(group => [
        'group-' + group.id, group.title.en, group.title.zh,
      ]),
      'contact.html': [
        ['contact', 'Contact details', '联系方式'],
        ['recruitment-title', 'Student opportunities', '学生招募'],
      ],
    };
    for (const link of navigation.querySelectorAll(':scope > a')) {
      const file = link.getAttribute('href');
      const entries = sections[file];
      if (!entries?.length) continue;

      const group = document.createElement('div');
      group.className = 'nav-group';
      const list = document.createElement('ul');
      list.className = 'nav-dropdown';
      list.id = 'nav-' + file.split('.')[0];
      list.hidden = true;
      for (const [id, en, zh] of entries) {
        const item = document.createElement('li');
        const shortcut = document.createElement('a');
        shortcut.href = id ? file + '#' + id : file;
        shortcut.textContent = en;
        shortcut.dataset.zh = zh;
        item.append(shortcut);
        list.append(item);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nav-disclosure';
      button.setAttribute('aria-controls', list.id);
      button.setAttribute('aria-expanded', 'false');
      const label = document.createElement('span');
      label.className = 'sr-only';
      label.textContent = link.textContent.trim() + ' submenu';
      label.dataset.zh = link.querySelector('[data-zh]').dataset.zh + '子菜单';
      button.append(label);
      link.before(group);
      group.append(link, button, list);

      button.addEventListener('click', () => {
        setExpandedGroup(expandedGroup === group && groupPinned ? null : group, true);
      });
      group.addEventListener('pointerenter', event => {
        if (!compactHeader.matches && event.pointerType === 'mouse' && expandedGroup !== group) setExpandedGroup(group);
      });
      group.addEventListener('pointerleave', () => {
        if (expandedGroup === group && !groupPinned && !list.contains(document.activeElement)) setExpandedGroup(null);
      });
    }
    // Keep every page in the static navigation, then group related destinations.
    for (const [child, parent] of [['news', 'team'], ['services', 'contact']]) {
      const link = navigation.querySelector(`:scope > a[href="${child}.html"]`);
      const list = navigation.querySelector('#nav-' + parent);
      if (!link || !list) continue;
      const item = document.createElement('li');
      item.className = 'nav-related';
      item.append(link);
      list.append(item);
    }
    navigation.closest('.masthead').classList.add('is-interactive');
  }
  function setExpandedGroup(group, pinned = false) {
    if (expandedGroup && expandedGroup !== group) {
      expandedGroup.querySelector('.nav-disclosure').setAttribute('aria-expanded', 'false');
      expandedGroup.querySelector('.nav-dropdown').hidden = true;
    }
    expandedGroup = group;
    groupPinned = pinned;
    if (group) {
      group.querySelector('.nav-disclosure').setAttribute('aria-expanded', 'true');
      group.querySelector('.nav-dropdown').hidden = false;
    }
  }
  function setMenu(open,restoreFocus=false) {
    setExpandedGroup(null);
    document.body.classList.toggle('menu-open',open);
    const button = $('#menu-toggle');
    if (!button) return;
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label', open ? (language === 'zh' ? '关闭菜单' : 'Close menu') : (language === 'zh' ? '打开菜单' : 'Open menu'));
    if (open) navigation?.querySelector('a')?.focus();
    if (restoreFocus) button.focus();
  }
  const hero = $('#home'), art = $('#hero-art');
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');revealObserver.unobserve(entry.target);}}),{threshold:.05});
    document.body.classList.add('js-ready');
    if (hero) new IntersectionObserver(entries=>document.body.classList.toggle('hero-away',!entries[0].isIntersecting)).observe(hero);
  }
  $('#language-toggle')?.addEventListener('click',()=>setLanguage(language === 'en' ? 'zh' : 'en'));
  $('#motion-toggle')?.addEventListener('click',()=>{userPaused = !userPaused;saveSetting('paused',String(userPaused));updateMotion();});
  reducedMotion.addEventListener('change',updateMotion);
  $('#menu-toggle')?.addEventListener('click',()=>setMenu(!document.body.classList.contains('menu-open')));
  navigation?.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  navigation?.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' || !event.target.matches('.nav-disclosure, .nav-group > a')) return;
    event.preventDefault();
    const group = event.target.closest('.nav-group');
    setExpandedGroup(group, true);
    group.querySelector('.nav-dropdown a').focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (expandedGroup) {
      const button = expandedGroup.querySelector('.nav-disclosure');
      const returnFocus = expandedGroup.contains(document.activeElement);
      setExpandedGroup(null);
      if (returnFocus) button.focus();
    } else if (document.body.classList.contains('menu-open')) setMenu(false, true);
  });
  function dismissNavigation(event) {
    if (expandedGroup && !expandedGroup.contains(event.target)) setExpandedGroup(null);
    if (document.body.classList.contains('menu-open') && !event.target.closest('.site-header')) setMenu(false);
  }
  document.addEventListener('click', dismissNavigation);
  document.addEventListener('focusin', event => {
    // A touch gives the next row focus before its click. Keep it under the finger.
    if (compactHeader.matches && navigation?.contains(event.target)) return;
    dismissNavigation(event);
  });
  compactHeader.addEventListener('change', () => setMenu(false));
  const refreshPublications = () => {
    renderPublications();
    if (language === 'zh') applyChineseSpacing();
  };
  $('#publication-search')?.addEventListener('input',refreshPublications);
  $('#publication-year')?.addEventListener('change',refreshPublications);
  $('#publication-type')?.addEventListener('change',refreshPublications);
  $$('[data-scene]').forEach(button=>button.addEventListener('click',()=>{scene = button.dataset.scene;updateScene();}));
  $('#animation-speed')?.addEventListener('input',event=>{const speed = Number(event.target.value);$('#speed-value').textContent = `${speed.toFixed(1)}×`;animation?.setSpeed(speed);});
  if (hero && art) {
    hero.addEventListener('pointermove',event=>{
      if(motionPaused() || event.pointerType !== 'mouse' || innerWidth <= 760) return;
      const bounds = hero.getBoundingClientRect();
      art.style.setProperty('--parallax-x',`${((event.clientX-bounds.left)/bounds.width-.5)*8}px`);
      art.style.setProperty('--parallax-y',`${((event.clientY-bounds.top)/bounds.height-.5)*5}px`);
    });
    hero.addEventListener('pointerleave',()=>{art.style.setProperty('--parallax-x','0px');art.style.setProperty('--parallax-y','0px');});
  }
  document.addEventListener('visibilitychange',()=>document.body.classList.toggle('page-inactive',document.hidden));
  setLanguage(language);
  // Preserve shared links from the previous website and the early preview.
  const legacyPages = {covers:'publications.html',research:'research.html',playground:'research.html#playground',publications:'publications.html',people:'team.html',updates:'news.html',resources:'resources.html',contact:'contact.html'};
  Object.assign(legacyPages,{team:'team.html',services:'services.html',news:'news.html','recruitment-alert':'contact.html#recruitment-title'});
  if (page === 'home' && legacyPages[location.hash.slice(1)]) {
    const destination = new URL(legacyPages[location.hash.slice(1)],location.href);
    destination.search = location.search;
    location.replace(destination.href);
  } else {
    const scrollToHash = () => {
      let id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      if (id === 'hero') id = 'home';
      document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});
    };
    requestAnimationFrame(scrollToHash);
    window.addEventListener('load',scrollToHash,{once:true});
    window.addEventListener('hashchange',scrollToHash);
  }
})();
