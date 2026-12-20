(() => {
 'use strict';
 const $=s=>document.querySelector(s);
 const node=(tag,cls='',text='')=>{
  const n=document.createElement(tag); n.className=cls; n.textContent=text; return n;
 };
 const link=(text,href,external=false)=>{
  const a=node('a','',text); a.href=href;
  if(external){a.target='_blank';a.rel='noopener noreferrer'}
  return a;
 };
 const button=(text,cls,fn)=>{const b=node('button',cls,text);b.onclick=fn;return b};
 const clean=v=>v.toLocaleLowerCase().replaceAll('ё','е').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const ru=(a,b)=>a.localeCompare(b,'ru');
 const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
 const plural=(n,a,b,c)=>fmt(n)+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c);
 const count=n=>plural(n,'место','места','мест');
 const cityCount=n=>plural(n,'город','города','городов');
 const distance=(a,b)=>{
  const d=Math.PI/180;
  const h=Math.sin((a[0]-b[0])*d/2)**2+Math.cos(a[0]*d)*Math.cos(b[0]*d)*Math.sin((a[1]-b[1])*d/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
 };
 const km=n=>n<1?Math.round(n*1000)+' м':fmt(n)+' км';
 const kinds={
  all:['Все','#ffdb34'],food:['Еда и кофе','#e5a678'],architecture:['Архитектура','#ffda32'],
  art:['Искусство','#cf94ff'],parks:['Парки','#aedf58'],districts:['Районы','#7bcada'],
  hotels:['Отели','#ff8889'],routes:['Маршруты','#c1ef36']
 };
 const views={map:'Карта',cities:'Города',near:'Рядом'};
 const params=new URLSearchParams(location.search);
 const view=Object.hasOwn(views,params.get('view'))?params.get('view'):'map';
 const cityView=view==='cities',near=view==='near';
 $('#atlas [data-mode="'+view+'"]').setAttribute('aria-current','page');
 const country=$('#country'), city=$('#city'),query=$('#query'),list=$('#list'),note=$('#note'),actions=$('#actions');
 const filters=new Set((params.get('layers')||'').split(',').filter(k=>Object.hasOwn(kinds,k)&&k!=='all'&&(cityView||k!=='routes')));
 let records=[],shown=[],center,limit=40,baseCities=[],allCities=[],aliases=new Map();
 let map,markers,tiles,me,errors=0,loads=0;
 const url=(page,args)=>page+'.html?'+new URLSearchParams(args);
 const detail=(m,kind)=>url(m.pages[kind]||Object.values(m.pages)[0],{item:m.keys[kind]||m.id});
 const mapsUrl=m=>m.cid?'https://maps.google.com/?cid='+m.cid:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([m.name,m.city,m.country].join(', '));
 const kindOf=m=>m.kinds.find(k=>filters.has(k))||m.kinds[0];
 function build([cafes,landmarks,museums,trails,points,sources,media]){
  const merged=new Map();
  function add(name,country,city,category,kind,page,trail){
   const id=name+'|'+city,pt=points[id],cid=media[id]?.cid;
   const key=trail?'route:'+id:(cid?'cid:'+cid:id);
   let m=merged.get(key)||aliases.get(id);
   if(!m){
    m={id,name,country,city,category,kinds:[],categories:[],pages:{},keys:{},pt,cid,src:sources[id],trail};
    merged.set(key,m); records.push(m);
   }
   if(!m.kinds.includes(kind)){m.kinds.push(kind);m.categories.push(category)}
   m.pages[kind]=page;m.keys[kind]=id;
   if(!m.pt&&pt){m.pt=pt;m.src=sources[id]}
   aliases.set(id,m);
  }
  for(const [name,city,category,extra={}] of cafes)if(!extra.closed)
   add(name,extra.country||window.venueCountries[city],city,category,'food','food');
  for(const [name,country,city,category] of landmarks)
   add(name,country,city,category,({'Архитектура':'architecture','Парк':'parks','Отель':'hotels'})[category]||'districts','places');
  for(const [name,country,city,category] of museums)add(name,country,city,category,'art','art');
  for(const t of trails)add(t.name,t.country,t.city,t.type==='walk'?'Пешком':'На велосипеде','routes','routes',t);
  const grouping=new Map();
  for(const m of records){
   m.search=clean([m.name,m.city,m.country,...m.categories,...Object.keys(m.keys).map(k=>kinds[k][0]),...Object.values(m.keys)].join(' '));
   if(!grouping.has(m.city))grouping.set(m.city,{name:m.city,country:m.country,items:[]});
   grouping.get(m.city).items.push(m);
  }
  allCities=[...grouping.values()].sort((a,b)=>ru(a.name,b.name));
  baseCities=allCities.filter(c=>cityView||c.items.some(m=>m.pt));
 }
 function initMap(world){
  map=L.map('map',{minZoom:-1,maxZoom:19,zoomSnap:.1,zoomControl:false,attributionControl:false,maxBounds:[[-85,-210],[85,210]],maxBoundsViscosity:.85}).setView([23,0],1);
  L.control.zoom({position:'topright',zoomInTitle:'Приблизить',zoomOutTitle:'Отдалить'}).addTo(map);
  L.control.attribution({prefix:false}).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://www.naturalearthdata.com/">Natural Earth</a>').addTo(map);
  map.createPane('world').style.zIndex=150;
  if(world)L.geoJSON(world,{pane:'world',interactive:false,style:{stroke:true,color:'#ada795',weight:.85,fillColor:'#f6efd9',fillOpacity:1}}).addTo(map);
  tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{minZoom:5,maxZoom:19,noWrap:true,updateWhenIdle:true,keepBuffer:1});
  tiles.on('tileerror',()=>errors++).on('tileload',()=>loads++).on('load',()=>{
   $('#tileWarning').hidden=!(errors&&loads===0&&map.getZoom()>=4.5);errors=loads=0;
  }).addTo(map);
  markers=L.layerGroup().addTo(map);
  map.on('zoomend',()=>{if(map.getZoom()<4.5)$('#tileWarning').hidden=true;draw()});
  $('#fit').onclick=fit;
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('#canvas'));
 }
 const visiblePoints=()=>shown.filter(m=>m.pt);
 function fit(){
  const p=visiblePoints().map(m=>m.pt);
  if(center&&!city.value&&!country.value){
   if(shown.length)map.fitBounds([center,...shown.slice(0,6).map(m=>m.pt)],{padding:[36,40],maxZoom:16,animate:false});
   else map.setView(center,14,{animate:false});
   return;
  }
  if(!p.length||(!city.value&&!country.value&&!query.value.trim()&&!filters.size)){
   map.fitBounds([[-59,-179],[81,179]],{padding:[8,14],animate:false});return;
  }
  if(p.length)map.fitBounds(p,{padding:[32,40],maxZoom:15,animate:false});

 }
 function popup(items,pt){
  const box=node('div');
  for(const m of items){
   const card=node('article');
   card.append(node('strong','',m.name),node('small','',[m.city,...m.categories].join(' · ')));
   const links=node('div','links');
   for(const k of m.kinds)links.append(link(m.kinds.length===1?'Открыть карточку':kinds[k][0],detail(m,k)));
   links.append(link('Google ↗',mapsUrl(m),true));
   if(m.src)links.append(link('Источник ↗',m.src,true));
   card.append(links);box.append(card);
  }
  L.popup({maxWidth:255,minWidth:168,autoPanPadding:[16,25]}).setLatLng(pt).setContent(box).openOn(map);
 }
 // Group in projected pixels, with an explicit list at the closest scale.
 function draw(){
  markers.clearLayers();
  const groups=[];
  for(const m of visiblePoints()){
   const p=map.project(m.pt);
   let group=groups.find(g=>g.at.distanceTo(p)<(map.getSize().x<520&&map.getZoom()<3?34:map.getZoom()>15?29:45));
   if(!group){group={at:p,items:[]};groups.push(group)}
   group.items.push(m);
   group.at=group.at.add(p.subtract(group.at).divideBy(group.items.length));
  }
  // Moving a centroid may bring two previously separate groups into contact.
  for(let i=0;i<groups.length;i++){
   for(let j=i+1;j<groups.length;j++){
    const a=groups[i],b=groups[j];
    if(a.at.distanceTo(b.at)>=(map.getSize().x<520&&map.getZoom()<3?34:map.getZoom()>15?29:45))continue;
    a.at=a.at.multiplyBy(a.items.length).add(b.at.multiplyBy(b.items.length)).divideBy(a.items.length+b.items.length);
    a.items.push(...b.items);groups.splice(j,1);i=-1;break;
   }
  }
  let labels=[];
  for(const g of groups){
   const items=g.items,n=items.length,one=items[0],pt=map.unproject(g.at);
   const name=n===1?one.name:count(n);
   const size=map.getSize().x<520&&map.getZoom()<3?32:n>99?45:n>1?37:33;
   const icon=node('i',n>1?'group':'single',n>1?String(n):'');
   icon.style.setProperty('--tone',kinds[kindOf(one)][1]);
   const marker=L.marker(pt,{title:name,alt:name,icon:L.divIcon({className:'pin',iconSize:[size,size],html:icon.outerHTML})}).addTo(markers);
   marker.getElement()?.setAttribute('aria-label',name);
   marker.on('click',()=>{
    if(n===1||map.getZoom()>=18||items.every(m=>m.pt.join()===one.pt.join()))popup(items,pt);
    else map.fitBounds(items.map(m=>m.pt),{padding:[40,45],maxZoom:18});
   });
   const cityLabel=items.every(m=>m.city===one.city)&&!city.value&&map.getZoom()<=7&&n>=5;
   if(cityLabel&&!labels.some(p=>p.distanceTo(g.at)<100)){
    labels.push(g.at);
    marker.bindTooltip(node('span','',one.city),{permanent:true,direction:'bottom',offset:[0,14],className:'map-label'});
   }else marker.bindTooltip(node('span','',name),{direction:'top',offset:[0,-14],className:'map-label'});
  }
 }
 function focus(m){
  if(!m.pt){location.href=detail(m,kindOf(m));return}
  if(matchMedia('(max-width:780px)').matches)$('#canvas').scrollIntoView({block:'center'});
  map.setView(m.pt,Math.max(map.getZoom(),16),{animate:false});popup([m],m.pt);
 }
 function pickOptions(el,entries,label,wanted){
  const opts=[new Option(label+' · '+fmt(entries.filter(([,n])=>n>0).length),'')];
  for(const [value,n] of entries)opts.push(new Option(value+' · '+fmt(n),value));
  el.replaceChildren(...opts);
  el.selectedIndex=0;
  if(entries.some(([value])=>value===wanted))el.value=wanted;
 }
 function fillCountries(q=clean(query.value.trim())){
  const counts=new Map();
  for(const c of baseCities)counts.set(c.country,(counts.get(c.country)||0)+c.items.filter(m=>matches(m)&&m.search.includes(q)).length);
  pickOptions(country,[...counts].sort(([a],[b])=>ru(a,b)),'Все страны',country.value);
 }
 const eligible=m=>cityView||!!m.pt;
 const matches=m=>eligible(m)&&(!filters.size||m.kinds.some(k=>filters.has(k)));
 function fillCities(selected,q=clean(query.value.trim())){
  const entries=baseCities.filter(c=>!country.value||c.country===country.value)
   .map(c=>[c.name,c.items.filter(m=>matches(m)&&m.search.includes(q)).length]);
  pickOptions(city,entries,'Все города',selected);
 }
 function layers(){
  const strip=$('#layers'),left=strip.scrollLeft;
  strip.replaceChildren();
  for(const [k,[label,color]] of Object.entries(kinds)){
   if(k==='routes'&&!cityView)continue;
   const b=button(label,'chip',()=>{
    if(k==='all')filters.clear();else if(filters.has(k))filters.delete(k);else filters.add(k);
    layers();render();
    strip.querySelector('[data-id="'+k+'"]').focus({preventScroll:true});
   });
   b.dataset.id=k;b.style.setProperty('--tone',color);
   b.setAttribute('aria-pressed',String(k==='all'?!filters.size:filters.has(k)));
   if(k!=='all')b.prepend(node('i','dot'));
   strip.append(b);
  }
  strip.scrollLeft=left;
 }
 function row(m){
  const r=cityView||!m.pt?link('',detail(m,kindOf(m))):button('','',()=>{
   list.querySelector('.on')?.classList.remove('on');r.classList.add('on');focus(m);
  });
  r.classList.add('row');
  const copy=node('span','copy');
  const label=m.trail?[m.category,fmt(m.trail.km)+' км']:[...m.categories];
  if(!city.value)label.unshift(m.city);
  const meta=node('small','',label.join(' · '));
  const dot=node('i','dot');dot.style.setProperty('--tone',kinds[kindOf(m)][1]);r.append(dot);
  copy.append(node('strong','',m.name),meta);
  r.append(copy,node('b','',center?km(m.dist):cityView||!m.pt?'↗':'⌖'));
  return r;
 }
 function cityRow(c){
  const a=link('',url('map',{view:'cities',city:c.name,...(filters.size?{layers:[...filters].join(',')}:{})}));a.className='row';
  const desc=node('span','copy'),entries=c.matches;
  const unique=new Set(entries.flatMap(m=>m.kinds));
  desc.append(node('strong','',c.name),node('small','',c.country+' · '+[...unique].map(k=>kinds[k][0].toLowerCase()).join(', ')));
  a.append(desc,node('b','',entries.length+' →'));return a;
 }
 function renderList(){
  list.replaceChildren();
  const catalogue=cityView&&!city.value;
  let rows=shown;
  if(catalogue){
   const chosen=new Set(shown);
   rows=baseCities.map(c=>({...c,matches:c.items.filter(m=>chosen.has(m))})).filter(c=>c.matches.length)
    .sort((a,b)=>b.matches.length-a.matches.length||ru(a.name,b.name));
  }
  const routeCount=shown.filter(m=>m.trail).length;
  const summary=count(shown.length-routeCount)+(routeCount?' · '+plural(routeCount,'маршрут','маршрута','маршрутов'):'');
  $('#counter').textContent=catalogue?cityCount(rows.length)+' · '+summary:
   near&&center?'По расстоянию · '+summary:summary+(cityView?' · на карте '+visiblePoints().length:'');
  for(const m of rows.slice(0,limit))list.append(catalogue?cityRow(m):row(m));
  if(!rows.length)list.append(node('p','summary','Ничего не нашлось. Выбери другой город или убери часть фильтров.'));
  $('#more').hidden=rows.length<=limit;
 }
 function render(){
  map.closePopup();
  const q=clean(query.value.trim());
  fillCountries(q);fillCities(city.value,q);
  limit=40;actions.replaceChildren();note.hidden=true;
  const here=records.filter(m=>(!country.value||m.country===country.value)&&(!city.value||m.city===city.value));
  shown=here.filter(m=>matches(m)&&m.search.includes(q));
  const say=text=>{note.hidden=false;note.textContent=text};
  if(near){
   if(center){
    for(const m of shown)m.dist=distance(m.pt,center);
    shown.sort((a,b)=>a.dist-b.dist);
    say(shown[0]?.dist>30?'В радиусе 30 км ничего нет. Дальше — ближайшие места из подборки.':'Расстояние по прямой от твоей позиции.');
    actions.append(button('Определить заново','',locate));
   }else{
    actions.append(button('Определить местоположение','',locate));
    say('Разреши доступ к геопозиции или выбери город вручную. Координаты не сохраняются.');
   }
  }else if(city.value){
   if(cityView&&here.some(m=>m.pt))actions.append(link('На карте',url('map',{city:city.value})));
   else if(!cityView)actions.append(link('Город целиком',url('map',{view:'cities',city:city.value})));
   if(cityView&&!visiblePoints().length&&shown.length)say('Для этих записей нет точных меток. Открой карточку в списке.');
  }
  if(cityView&&city.value&&!here.some(m=>m.pt)){
   $('#canvas').hidden=true;
   document.querySelector('main').classList.add('only-list');
  }else if($('#canvas').hidden){
   $('#canvas').hidden=false;
   document.querySelector('main').classList.remove('only-list');map.invalidateSize();
  }
  if(!center)shown.sort((a,b)=>ru(a.name,b.name));
  if(cityView)shown.sort((a,b)=>Number(!!b.trail)-Number(!!a.trail));
  $('#heading').textContent=cityView&&city.value?city.value:views[view];
  $('#clear').hidden=!(filters.size||q||city.value||country.value);
  $('#atlas [data-mode="cities"]').href=url('map',{view:'cities',...(city.value&&!cityView?{city:city.value}:{}),...(country.value&&!city.value&&!cityView?{country:country.value}:{})});
  $('.erase').hidden=!query.value;
  geoFields.forEach(f=>f.sync());
  $('#results').scrollTop=0;renderList();fit();draw();
  const u=new URL(location.href);
  for(const [k,v] of Object.entries({view:view==='map'?'':view,country:country.value,city:city.value,layers:[...filters].join(','),item:''})){
   if(v)u.searchParams.set(k,v);else u.searchParams.delete(k);
  }
  history.replaceState(null,'',u);
 }
 function locate(){
  note.hidden=false;note.textContent='Определяю местоположение…';
  const fail=()=>{note.hidden=false;note.textContent='Не удалось определить позицию. Выбери город или разреши геолокацию в браузере.'};
  if(!navigator.geolocation){fail();return}
  navigator.geolocation.getCurrentPosition(({coords})=>{
   center=[coords.latitude,coords.longitude];
   if(me)me.remove();
   me=L.circleMarker(center,{radius:8,weight:3,fillColor:'#2163ca',color:'#fff',fillOpacity:1}).bindTooltip('Ты здесь').addTo(map);
   country.value='';fillCities('');render();
  },fail,{timeout:10000,maximumAge:60000});
 }
 const geoFields=[country,city].map(window.geoPicker);
 $('.erase').onclick=()=>{query.value='';query.focus();render()};
 function init(data){
  build(data);
  initMap(data[7]);
  const m=aliases.get(params.get('item'));
  const selected=m?.city||params.get('city')||'';
  if(m)filters.clear();
  const chosen=baseCities.find(c=>c.name===selected);
  fillCountries();country.value=chosen?.country||params.get('country')||'';
  if(country.selectedIndex<0)country.selectedIndex=0;
  fillCities(chosen?.name);layers();
  country.onchange=()=>{city.value='';render()};
  city.onchange=()=>{if(city.value&&!country.value)country.value=baseCities.find(c=>c.name===city.value)?.country||'';render()};
  query.oninput=render;
  $('#more').onclick=()=>{limit+=40;renderList()};
  $('#clear').onclick=()=>{filters.clear();layers();country.value=query.value='';fillCities('');render()};
  render();
  if(m?.pt)focus(m);
  else if(m){note.hidden=false;note.textContent='Для «'+m.name+'» точной метки пока нет. Показываю другие места в городе.'}
  if(near&&!params.has('city')&&!params.has('country'))locate();
 }
 $('#credit').onclick=()=>$('#credits').showModal();
 $('#heading').textContent=views[view];
 document.title=views[view]+' — From Leonid';
 const read=async name=>{const r=await fetch(name+'.json?v='+(name==='trails'?16:13));if(!r.ok)throw Error(name);return r.json()};
 Promise.all(['cafes','landmarks','museums','trails','map-points','map-sources','venue-media','world'].map(k=>
  ['world','venue-media','map-sources'].includes(k)?read(k).catch(()=>null).then(v=>v||(k==='world'?null:{})):read(k)
 )).then(init).catch(e=>{
  console.error(e);$('#counter').textContent='Не удалось открыть карту.';
  list.replaceChildren(button('Попробовать ещё раз','summary',()=>location.reload()));
 });
})();
