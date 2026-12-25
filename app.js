const properties = [
  {id:1,type:'Apartamento',title:'Apartamento iluminado',location:'Asa Sul · Brasília',price:820000,priceLabel:'R$ 820 mil',bedrooms:3,baths:2,area:'77 m²',source:'61 Imóveis',operation:'comprar',image:'image-1',tag:'Destaque'},
  {id:2,type:'Casa',title:'Casa com jardim e espaço',location:'Lago Norte · Brasília',price:1550000,priceLabel:'R$ 1,55 mi',bedrooms:4,baths:4,area:'310 m²',source:'DFimóveis',operation:'comprar',image:'image-2',tag:'Imóvel seguro'},
  {id:3,type:'Apartamento',title:'Vista livre no coração do Plano',location:'Asa Norte · Brasília',price:5400,priceLabel:'R$ 5.400 / mês',bedrooms:3,baths:2,area:'108 m²',source:'QuintoAndar',operation:'alugar',image:'image-3',tag:'Novo'},
  {id:4,type:'Kitnet / Studio',title:'Studio moderno e prático',location:'Águas Claras · Brasília',price:360000,priceLabel:'R$ 360 mil',bedrooms:1,baths:1,area:'38 m²',source:'ZAP Imóveis',operation:'comprar',image:'image-4',tag:'Oportunidade'},
  {id:5,type:'Apartamento',title:'Conforto perto do metrô',location:'Águas Claras · Brasília',price:2900,priceLabel:'R$ 2.900 / mês',bedrooms:2,baths:2,area:'65 m²',source:'Imoble',operation:'alugar',image:'image-5',tag:'Bem localizado'},
  {id:6,type:'Casa',title:'Refúgio com área verde',location:'Jardim Botânico · Brasília',price:1250000,priceLabel:'R$ 1,25 mi',bedrooms:3,baths:3,area:'250 m²',source:'OLX',operation:'comprar',image:'image-6',tag:'Exclusivo'}
];

const portals = [
  {name:'DFimóveis',description:'Portal especializado no DF e Entorno.',url:'https://www.dfimoveis.com.br/'},
  {name:'61 Imóveis',description:'Imobiliária brasiliense, com foco local.',url:'https://www.61imoveis.com/'},
  {name:'Imoble',description:'Portal de imóveis em Brasília e Goiás.',url:'https://imoble.com.br/'},
  {name:'OLX',description:'Anúncios de proprietários e imobiliárias.',url:'https://www.olx.com.br/imoveis/estado-df/brasilia'},
  {name:'ZAP Imóveis',description:'Grande variedade de ofertas no DF.',url:'https://www.zapimoveis.com.br/venda/imoveis/df+brasilia/'},
  {name:'QuintoAndar',description:'Aluguel simples e digital em Brasília.',url:'https://www.quintoandar.com.br/alugar/imovel/brasilia-df-brasil'}
];

let operation = 'comprar';
const saved = new Set(JSON.parse(localStorage.getItem('achoudf-saved') || '[]'));
const money = value => value >= 1000000 ? '1-99999999' : value >= 500000 ? '500000-1000000' : '0-500000';

function renderPortals() {
  document.querySelector('#portalGrid').innerHTML = portals.map((portal, index) => `<article class="portal-card"><div class="portal-logo">${portal.name === 'DFimóveis' ? 'DF<span>imóveis</span>' : portal.name}</div><p>${portal.description}</p><a class="portal-link" href="${portal.url}" target="_blank" rel="noreferrer">Buscar em ${index === 0 ? 'DFimóveis' : portal.name} ↗</a></article>`).join('');
}

function renderProperties() {
  const type = document.querySelector('#propertyType').value;
  const region = document.querySelector('#region').value;
  const bedrooms = document.querySelector('#bedrooms').value;
  const price = document.querySelector('#priceRange').value;
  let filtered = properties.filter(item => item.operation === operation && (type === 'todos' || item.type === type) && (region === 'todos' || item.location.startsWith(region)) && (bedrooms === 'todos' || item.bedrooms >= Number(bedrooms)) && (price === 'todos' || money(item.price) === price));
  const sort = document.querySelector('#sortSelect').value;
  if (sort === 'price-asc') filtered.sort((a,b) => a.price-b.price);
  if (sort === 'price-desc') filtered.sort((a,b) => b.price-a.price);
  document.querySelector('#resultCount').textContent = filtered.length;
  document.querySelector('#cardsGrid').innerHTML = filtered.length ? filtered.map(item => `<article class="property-card"><div class="property-image ${item.image}"><span class="tag">${item.tag}</span><button class="save-card ${saved.has(item.id) ? 'saved' : ''}" data-save="${item.id}" aria-label="${saved.has(item.id) ? 'Remover dos salvos' : 'Salvar imóvel'}">${saved.has(item.id) ? '♥' : '♡'}</button></div><div class="property-content"><div class="property-type">${item.type} · ${item.operation}</div><h3 class="property-title">${item.title}</h3><p class="property-location">⌖ ${item.location}</p><div class="property-meta"><span><b>${item.bedrooms}</b> quartos</span><span><b>${item.baths}</b> banheiros</span><span><b>${item.area}</b></span></div><div class="property-footer"><strong class="property-price">${item.priceLabel}</strong><span class="property-source">via ${item.source}</span></div></div></article>`).join('') : '<div class="empty-state"><h3>Nenhum imóvel nesta combinação</h3><p>Tente remover algum filtro ou pesquisar nos portais abaixo.</p></div>';
  document.querySelector('#searchSummary').textContent = `${filtered.length} ${filtered.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'} · Brasília, DF`;
  document.querySelectorAll('[data-save]').forEach(button => button.addEventListener('click', () => { const id = Number(button.dataset.save); saved.has(id) ? saved.delete(id) : saved.add(id); localStorage.setItem('achoudf-saved', JSON.stringify([...saved])); updateSavedCount(); renderProperties(); }));
}

function updateSavedCount() { document.querySelector('#savedCount').textContent = saved.size; }
document.querySelectorAll('.search-tab').forEach(tab => tab.addEventListener('click', () => { operation = tab.dataset.operation; document.querySelectorAll('.search-tab').forEach(item => { item.classList.toggle('active', item === tab); item.setAttribute('aria-selected', item === tab); }); renderProperties(); }));
document.querySelector('#searchForm').addEventListener('submit', event => { event.preventDefault(); renderProperties(); document.querySelector('#resultados').scrollIntoView({behavior:'smooth', block:'start'}); });
document.querySelector('#advancedToggle').addEventListener('click', () => { const fields = document.querySelector('#advancedFields'); fields.hidden = !fields.hidden; document.querySelector('#advancedToggle').textContent = fields.hidden ? '＋ Mais filtros' : '− Ocultar filtros'; });
['propertyType','priceRange','bedrooms','region','sortSelect'].forEach(id => document.querySelector(`#${id}`).addEventListener('change', renderProperties));
document.querySelector('#savedButton').addEventListener('click', () => { if (!saved.size) return alert('Você ainda não salvou nenhum imóvel. Clique no coração de um anúncio para guardá-lo aqui.'); alert(`${saved.size} ${saved.size === 1 ? 'imóvel salvo' : 'imóveis salvos'} neste navegador.`); });
renderPortals(); updateSavedCount(); renderProperties();
