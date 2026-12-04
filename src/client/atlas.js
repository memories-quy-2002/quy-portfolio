'use strict';

/* The Atlas and the dedicated stack page share the same tools and case studies. */
const atlasDefaultGroup = 'backend';
const atlasDefaultTool = 'NestJS';
const atlasIcons = {languages:'code-xml',frontend:'monitor',backend:'server',data:'database',delivery:'workflow'};
const atlasWires = {
 languages:'M130 42H162L192 108H210',
 frontend:'M290 42H258L228 108H210',
 backend:'M130 108H210',
 data:'M290 108H210',
 delivery:'M210 156V108',
};
const atlasGroup = id => stackData.find(group => group.id === id);
const atlasDescription = tool => tool[language === 'vi' ? 3 : 2];

function atlasToolDetails(tool) {
 const related = technologyProjects(tool[0]);
 return `<strong>${escapeText(tool[0])}</strong><p>${escapeText(atlasDescription(tool))}</p>${related.length
  ? `<ul>${related.map(project => `<li><a href="${urlFor(project)}">${escapeText(project.name)}</a></li>`).join('')}</ul>`
  : `<p>${pick(['In my toolkit, with no linked case study yet.','Có trong bộ công nghệ, chưa có case study liên kết.'])}</p>`}`;
}

function atlasHero() {
 const group = atlasGroup(atlasDefaultGroup);
 return `<aside class="hero-atlas" aria-labelledby="hero-atlas-title">
  <div class="atlas-hero-head"><h2 id="hero-atlas-title">Tech Atlas</h2><span>${pick(['5 groups','5 nhóm'])}</span></div>
  <div class="atlas-board">
   <svg class="atlas-wires" aria-hidden="true" viewBox="0 0 420 210" preserveAspectRatio="none">${Object.entries(atlasWires).map(([id,d])=>`<path data-atlas-wire="${id}" d="${d}"/>`).join('')}</svg>
   <span class="atlas-core" aria-hidden="true">${icon('cpu')}</span>
   ${stackData.map(item => `<a class="atlas-node" data-atlas-node="${item.id}" href="${localizePath('/tech-stack/')}#${item.id}">${icon(atlasIcons[item.id])}<span>${escapeText(pick(item.title))}</span></a>`).join('')}
  </div>
  <div class="atlas-hero-foot">
   <p data-atlas-hero-summary aria-live="polite">${escapeText(group.tools.slice(0,3).map(tool=>tool[0]).join(' · '))}</p>
   <a href="#tech-atlas" data-atlas-open>${pick(['Explore the stack','Khám phá công nghệ'])}</a>
  </div>
 </aside>`;
}

function atlasExplorer() {
 const group = atlasGroup(atlasDefaultGroup);
 return `<section class="section atlas-section" id="tech-atlas" aria-labelledby="atlas-title">
  <div class="section-heading"><div>${label(t('stackLabel'))}<h2 id="atlas-title" tabindex="-1">Tech Atlas</h2><p class="muted">${pick(['Explore by category or see which technologies appear in each case study.','Khám phá theo nhóm hoặc xem công nghệ gắn với từng case study.'])}</p></div>${button('/tech-stack/',t('stack'))}</div>
  <div class="atlas-explorer">
   <div class="atlas-toolbar" data-atlas-controls hidden>
    <label>${pick(['View by project','Lọc theo dự án'])}<select data-atlas-scope><option value="">${pick(['All technologies','Tất cả công nghệ'])}</option>${projectData.map(project=>`<option value="${project.id}">${escapeText(project.name)}</option>`).join('')}</select></label>
    <label>${pick(['Find a technology','Tìm công nghệ'])}<input type="search" data-atlas-search placeholder="${pick(['e.g. Kafka, Playwright','VD: Kafka, Playwright'])}"></label>
   </div>
   <div class="atlas-groups" data-atlas-groups role="group" aria-label="${pick(['Technology groups','Nhóm công nghệ'])}" hidden>${stackData.map(item=>`<button type="button" data-atlas-group="${item.id}" aria-pressed="${item.id===group.id}">${icon(atlasIcons[item.id])}<span>${escapeText(pick(item.title))}</span></button>`).join('')}</div>
   <div class="atlas-inspector">
    <div><p class="eyebrow atlas-count" data-atlas-count role="status"></p><h3 data-atlas-category>${escapeText(pick(group.title))}</h3><p data-atlas-description>${escapeText(pick(group.desc))}</p><div class="atlas-tools" data-atlas-tools role="group" aria-label="${pick(['Technology results','Kết quả công nghệ'])}"></div></div>
    <div class="atlas-detail" data-atlas-detail aria-live="polite" aria-atomic="true">${atlasToolDetails(group.tools.find(tool=>tool[0]===atlasDefaultTool))}</div>
   </div>
  </div>
 </section>`;
}

function setupAtlas(root) {
 const hero = root.querySelector('.hero-atlas');
 if (!hero?.matches?.('.hero-atlas')) return; // Static rendering has no DOM to enhance.
 const explorer = root.querySelector('.atlas-explorer');
 const qs = key => explorer.querySelector(`[data-atlas-${key}]`);
 const groupButtons = [...explorer.querySelectorAll('[data-atlas-group]')];
 const nodes = [...hero.querySelectorAll('[data-atlas-node]')];
 const query = qs('search');
 const scope = qs('scope');
 const tools = qs('tools');
 const detail = qs('detail');
 let active = atlasDefaultGroup;
 let selected = atlasDefaultTool;
 let heroGroup = atlasDefaultGroup;
 const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').trim();
 const listed = scopeId => tool => !scopeId || technologyProjects(tool[0]).some(project=>project.id===scopeId);

 function renderHero() {
  const group = atlasGroup(heroGroup);
  nodes.forEach(node => node.setAttribute('aria-current',String(node.dataset.atlasNode===heroGroup)));
  hero.querySelectorAll('[data-atlas-wire]').forEach(wire=>wire.classList.toggle('is-active',wire.dataset.atlasWire===heroGroup));
  hero.querySelector('[data-atlas-hero-summary]').textContent = group.tools.slice(0,3).map(tool=>tool[0]).join(' · ');
 }

 function renderExplorer() {
  const allowed = listed(scope.value);
  const term = normalize(query.value);
  const group = atlasGroup(active);
  const results = (term ? stackData.flatMap(item=>item.tools) : group.tools).filter(tool=>allowed(tool) && normalize(tool[0]).includes(term));
  const scopeCount = stackData.reduce((count,item)=>count+item.tools.filter(allowed).length,0);
  qs('count').textContent = term
   ? pick([`${results.length} search ${results.length===1?'result':'results'}`,`${results.length} kết quả tìm kiếm`])
   : pick([`${scopeCount} technologies in this view`,`${scopeCount} mục công nghệ trong bộ lọc`]);
  qs('category').textContent = term ? pick(['Search results','Kết quả tìm kiếm']) : pick(group.title);
  qs('description').textContent = term ? '' : pick(group.desc);
  groupButtons.forEach(b=>{
   b.disabled = !atlasGroup(b.dataset.atlasGroup).tools.some(allowed);
   b.setAttribute('aria-pressed',String(!term && b.dataset.atlasGroup===active));
  });
  if (!results.some(tool=>tool[0]===selected)) selected = results[0]?.[0];
  tools.innerHTML = results.map(tool=>`<button type="button" data-atlas-tool="${escapeText(tool[0])}" aria-pressed="${tool[0]===selected}">${escapeText(tool[0])}</button>`).join('');
  detail.innerHTML = selected
   ? atlasToolDetails(results.find(tool=>tool[0]===selected))
   : `<p>${pick(['No matching technologies. Try another term or project.','Không tìm thấy công nghệ phù hợp. Thử đổi từ khóa hoặc dự án.'])}</p>`;
 }
 function chooseGroup(id) {
  active = id;
  selected = id === atlasDefaultGroup ? atlasDefaultTool : '';
  query.value = '';
 }
 nodes.forEach(node=>node.addEventListener('click',event=>{
  if (event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  heroGroup=node.dataset.atlasNode;
  renderHero();
 }));
 hero.querySelector('[data-atlas-open]').addEventListener('click',event=>{
  if (event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  scope.value='';
  chooseGroup(heroGroup);
  renderExplorer();
  root.querySelector('#atlas-title').focus({preventScroll:true});
 });
 groupButtons.forEach(b=>b.addEventListener('click',()=>{
  chooseGroup(b.dataset.atlasGroup);
  renderExplorer();
 }));
 tools.addEventListener('click',event=>{
  const b=event.target.closest('[data-atlas-tool]');
  if (!b) return;
  selected=b.dataset.atlasTool;
  tools.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
  detail.innerHTML=atlasToolDetails(stackData.flatMap(group=>group.tools).find(tool=>tool[0]===selected));
 });
 scope.addEventListener('change',()=>{
  const allowed=listed(scope.value);
  if (!atlasGroup(active).tools.some(allowed)) active=stackData.find(group=>group.tools.some(allowed))?.id || atlasDefaultGroup;
  renderExplorer();
 });
 query.addEventListener('input',renderExplorer);
 qs('controls').hidden=false;
 qs('groups').hidden=false;
 renderHero();
 renderExplorer();
}
