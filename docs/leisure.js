(() => {
 'use strict';
 const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
 const archived=$('#archived'),meal=$('#meal'),withPhoto=$('#withPhoto');
 const isPlaces=document.body.dataset.kind==='places',isFood=!!meal,geographic=isFood||isPlaces;
 const tabs=['food','architecture','parks','districts','hotels'];
 const covers=[
  ['art/flat-white-daylight.webp','Флэт уайт в гранёном стакане на террасе'],
  ['art/places-architecture.webp','Архитектурный коллаж с Habitat 67 на набережной Монреаля'],
  ['art/places-park.webp','Пальмовая оранжерея и пруд в садах Кью'],
  ['art/places-streets.webp','Парижская улица с велосипедисткой, прохожими и террасой кафе'],
  ['art/places-hotels.webp','Терраса отеля с бассейном у моря']
 ];
 const art=document.body.dataset.collection==='art';
 const routes=document.body.dataset.collection==='routes', prefKey='same-kino-prefs', marksKey=art?'art-marks-1':routes?'routes-marks-1':'food-marks-1';
 const query=$('#query'), country=$('#country'), city=$('#city'), distance=$('#distance'), order=$('#sort'), unseen=$('#unseen');
 const types=$$('[data-type]'),lists=$$('[data-list]'), details=$('#details'), about=$('#aboutList'), logo=$('.logo');
 const load=key=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
 const save=(key,obj)=>{try{localStorage.setItem(key,JSON.stringify(obj))}catch{$('#failure').hidden=false}};
 let prefs=load(prefKey),marks=load(marksKey),data=[],listed=[],type=0,list=0,limit=30,lastPick,noticeTimer;
 if(geographic){
  const requested=new URLSearchParams(location.search).get('tab');
  if(isPlaces&&requested==='food')location.replace('food.html'+location.hash);
  type=isPlaces?Math.max(1,tabs.indexOf(requested)):0;
  setPlaceTab();
 }
 function setPlaceTab(){
  const url=new URL(location.href);
  if(type>1)url.searchParams.set('tab',tabs[type]);else url.searchParams.delete('tab');
  if(url.href!==location.href)history.replaceState(null,'',url);
  document.body.dataset.tab=tabs[type];
  document.title=isFood?'Еда и кофе — Food from Leonid':['','Архитектура','Парки и сады','Районы и улицы','Отели'][type]+' — Places from Leonid';
  const picture=$('.hero picture img');
  const [src,alt]=covers[type];
  if(picture.getAttribute('src')!==src)picture.src=src;
  picture.alt=alt;

 }
 const countries=window.venueCountries;
 const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2});
 const duration=n=>[n>=60?Math.floor(n/60)+' ч':'',n%60?n%60+' мин':''].filter(Boolean).join(' ');
 const clean=s=>s.toLowerCase().replaceAll('ё','е').replaceAll('ø','o').replaceAll('æ','ae').replaceAll('ß','ss').replaceAll('ł','l').replaceAll('đ','d').normalize('NFD').replace(/[\u0300-\u0308]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const plural=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c);
 const sortRu=(a,b)=>a.localeCompare(b,'ru',{numeric:true,sensitivity:'base'});
 const unique=items=>Array.from(new Set(items.filter(Boolean))).sort(sortRu);
 const id=m=>JSON.stringify([m.name,m.city,m.category,m.km]);
 const state=m=>marks[id(m)]||0;
 const setActive=(el,val)=>el.setAttribute('aria-pressed',String(val));
 const want=()=>art?'Хочу посетить':routes?(type?'Хочу проехать':'Хочу пройти'):'Хочу посетить';
 const root=document.documentElement;
 function style(){
  root.dataset.theme=prefs.theme==='light'?'light':'dark';
  root.dataset.style=prefs.style==='plain'?'plain':'marker';
  $('meta[name=theme-color]').content=root.dataset.theme==='dark'?'#191c22':'#faf6ec';
  $$('[data-pref]').forEach(btn=>setActive(btn,btn.value===root.dataset[btn.dataset.pref]));
 }
 style();
 $$('[data-pref]').forEach(b=>b.onclick=()=>{prefs[b.dataset.pref]=b.value;save(prefKey,prefs);style()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.prefs').open=false});
 document.addEventListener('click',e=>{if(!e.target.closest('.prefs'))$('.prefs').open=false});
 logo.onclick=()=>setActive(logo,logo.classList.toggle('alt'));
 $('#learn').onclick=()=>{about.showModal();about.scrollTop=0};
 $('#browse').onclick=$('#aboutClose').onclick=()=>about.close();
 $('#dismiss').onclick=()=>details.close();
 for(const dialog of [details,about])dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 };
 const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 const street='M3 21L9 3M21 21L15 3M12 5V7M12 11V13M12 17V20';
 const block='M2 21H22M4 20V7L10 4V20M10 20V9L16 6V20M16 20V11L20 9V20M7 10V11M7 15V16M13 12V13M13 16V17';
 const glyphs={
  'Квартал':block,'Район':block,'Улица':street,
  'Набережная':'M3 6H21M6 3V13M18 3V13M2 16q2-2 5 0t5 0t5 0t5 0M2 20q2-2 5 0t5 0t5 0t5 0',
  'Площадь':'M2 19L6 10H18L22 19ZM12 14V4M9 5H15M8 14H16',
  'Отель':'M2 19V5M2 16H22V19M2 13H21V11Q21 8 18 8H11V13M8 10A2 2 0 1 1 4 10A2 2 0 0 1 8 10',
  'Рынок':'M4 10V21H20V10M2 10L5 3H19L22 10C22 14 17 14 17 10C17 14 12 14 12 10C12 14 7 14 7 10C7 14 2 14 2 10ZM8 21V16H16V21',
  'Фуд-корт':'M3 16A9 9 0 0 1 21 16ZM2 19H22M12 7V4M10 4H14',
  'Парк':'M12 22V12M8 13l4 4 4-5M8 18a5.5 5.5 0 0 1-3-10 7 7 0 0 1 14 0 5.5 5.5 0 0 1-3 10ZM4 22h16',
  'Архитектура':'M2 21H22M4 21V6L14 2V21M14 9L20 11V21M7 9V8M10.5 8V7M7 13V12M10.5 12V11M7 17V16M10.5 16V15M17 14V15M17 18V19',
  'Музей':'M2 9L12 3 22 9ZM3 21H21M5 18H19M6 9V18M10 9V18M14 9V18M18 9V18',
  'Галерея':'M2 4H22V20H2ZM2 17L9 10 15 17 18 13 22 17M18 8a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0',
  'Арт-центр':'M2 19L7 5 15 19ZM18 3a4 4 0 1 0 .1 0ZM16 14H22V20H16Z',
  'Бар':'M2 4H22L12 14ZM12 14V21M6 21H18M6 8H18',
  'Пекарня':'M3 19C0 13 3 6 8 6L10 3H14L16 6C21 6 24 13 21 19L16 15L14 17H10L8 15Z M8 6V15M16 6V15',
  'Ресторан':'M3 3V9Q6 14 9 9V3M6 3V21M18 3Q13 7 14 14H18V3M18 14V21',
  'Кафе':'M2 7H17V11C17 21 2 21 2 11ZM17 8H20Q25 12 17 14M3 21H18M6 2L5 4M11 2L10 4',
  'Кофейня':'M4 8H18L16 20H6ZM2 8L4 4H18L20 8ZM5 12H17M6 16H16'
 };
 function sketch(m){
  if(!m.points){
   const image=document.createElement('span');
   image.className='activity-icon';
   image.innerHTML=icon(m.type===1?'M9 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm14 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 17l4-8h8l-5 8H5ZM7 5h4M8 5l4 12m7 0L16 4h3':'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM6 13l1-4 5-2 2 5 4 1m-6-6-2 7 4 3 1 5m-5-8-1 4-4 4');
   return image;
  }
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 200 128');svg.setAttribute('aria-hidden','true');
  const line=document.createElementNS(svg.namespaceURI,'polyline');
  line.setAttribute('points',m.points);svg.append(line);return svg
 }
 const locationName=m=>[...new Set([m.country,m.city].filter(Boolean))].join(' · ');
 function addMedia(m,info){
  if(!m.image)return;
  const frame=document.createElement('figure');
  frame.className='venue-photo';
  const credit=document.createElement('a');
  credit.target='_blank';credit.rel='noopener noreferrer';
  credit.href=m.credit;
  credit.setAttribute('aria-label','Источник фотографии — '+m.name);
  const pic=document.createElement('img');
  pic.alt=m.name+' · '+m.city;
  pic.decoding='async';pic.onerror=()=>frame.remove();
  pic.src=m.image;
  credit.append(pic);frame.append(credit);
  if(m.caption){
   const note=document.createElement('figcaption');
   note.textContent=m.caption;
   note.style.cssText='margin-top:.55rem;font-size:.875rem;line-height:1.35;opacity:.82';
   frame.append(note);
  }
  info.prepend(frame);
 }
 details.addEventListener('close',()=>{if(!details.open)$('#info .venue-photo')?.remove()});
 function show(m){
  $('#detailTitle').textContent=m.name;
  $('.detail-meta').textContent=[locationName(m),m.category,m.closed].filter(Boolean).join(' · ');
  const info=$('#info');info.replaceChildren();
  if(routes){
   info.innerHTML='<div class="track"></div><dl><div><dt>Расстояние</dt><dd></dd></div><div><dt>В пути</dt><dd></dd></div><div><dt>Набор высоты</dt><dd></dd></div></dl><p>Схема по данным Komoot. Перед выходом уточни путь по карте.</p>';
   if(m.points)$('.track').append(sketch(m));
   else{$('.track').remove();info.querySelector('p').remove()}
   const stats=[fmt(m.km)+' км',duration(m.minutes),m.ascent==null?'—':fmt(m.ascent)+' м'];
   $$('#info dd').forEach((el,i)=>el.textContent=stats[i]);
   window.mountDistance(info,m);
  }else{
   if(art){
    $('#official').hidden=!m.site;
    if(m.site)$('#official').href=m.site;else $('#official').removeAttribute('href');
    $('#official').textContent=({'Музей':'Сайт музея','Галерея':'Сайт галереи','Арт-центр':'Сайт арт-центра'}[m.category]||'Сайт')+' ↗';
   }else {
    const p=document.createElement('p');
    const source=$('#official');
    source.hidden=!m.site;
    source.removeAttribute('href');
    if(m.site){
     source.href=m.site;
     source.textContent=(m.note?(m.category==='Парк'?'О парке':'Об архитектуре'):'Сайт места')+(/\.pdf(?:$|[?#])/i.test(m.site)?' · PDF':'')+' ↗';
    }
    if(m.note)p.className='landmark';
    p.textContent=m.note?m.note:m.closed?'Перед поездкой проверь, открылось ли заведение снова.':m.name==='Casa Magnagati'?'Ранее — '+m.alias:'';
    if(p.textContent)info.append(p);
   }
  }
  $('.services').hidden=routes;
  if(!routes){
   const q=encodeURIComponent([...new Set([m.name,m.city,m.country].filter(Boolean))].join(', '));
   addMedia(m,info);
   $('#google').href=m.cid?'https://maps.google.com/?cid='+m.cid:'https://www.google.com/maps/search/?api=1&query='+q;
   $('#yandex').href='https://yandex.ru/maps/?text='+q;
  }
  if(!m.closed){
   const link=document.createElement('a');
   link.className='map-link';
   link.href='map.html?'+new URLSearchParams(routes?{view:'cities',city:m.city}:{item:m.name+'|'+m.city});
   link.textContent=routes?'Ещё в этом городе →':'На общей карте →';
   info.append(link);
  }
  details.showModal();details.scrollTop=0;
 }
 function row(m){
  const el=document.createElement('article');
  el.className='row'+(state(m)===2?' seen':'');
  el.innerHTML='<button class="movie" aria-haspopup="dialog"><span class="sketch" aria-hidden="true"></span><span class="entry"><strong></strong><small></small></span></button><button class="row-action">'+icon('M12 20.7 3.4 12A5.85 5.85 0 0 1 12 4.1 5.85 5.85 0 0 1 20.6 12Z')+'</button><label class="check"><input type="checkbox"></label>';
  const [title,heart,seen]=el.children,box=seen.firstChild;
  const visual=title.firstElementChild;
  if(routes)visual.append(sketch(m));else visual.innerHTML=icon(glyphs[m.category]||glyphs['Кафе']);
  title.querySelector('strong').textContent=m.name;
  title.querySelector('small').textContent=routes?[locationName(m),fmt(m.km)+' км',duration(m.minutes)].join(' · '):[locationName(m),m.category,m.closed].filter(Boolean).join(' · ');
  title.onclick=()=>show(m);
  heart.title=want();heart.setAttribute('aria-label',heart.title+' — '+m.name);setActive(heart,state(m)===1);
  box.checked=state(m)===2;seen.title='Уже был';box.setAttribute('aria-label',seen.title+' — '+m.name);
  function toggle(target){
   const old=state(m),next=old===target?0:target;
   marks[id(m)]=next;save(marksKey,marks);
   const keyboard=el.contains(document.activeElement);
   if(list||unseen.checked){
    render();
    clearTimeout(noticeTimer);
    const notice=$('#notice'),undo=$('#notice button');
    $('#notice span').textContent=next===2?'Уже был':next===1?'Сохранено':'Отметка снята';
    notice.hidden=false;undo.hidden=false;
    undo.onclick=()=>{marks[id(m)]=old;save(marksKey,marks);notice.hidden=true;render()};
    noticeTimer=setTimeout(()=>notice.hidden=true,4200);
   }else{
    const replacement=row(m);el.replaceWith(replacement);counts();
    if(keyboard)replacement.querySelector(target===1?'.row-action':'input').focus({preventScroll:true});
   }
  }
  heart.onclick=()=>toggle(1);box.onchange=()=>toggle(2);
  return el
 }
 const photoOK=m=>!withPhoto?.checked||!!m.image;
 const available=m=>!m.closed || !!archived?.checked || !!(list && state(m)===list);
 const typeMatch=(m,n=type)=>available(m)&&((art&&n===0)||m.type===n);
 function counts(){
  const group=data.filter(m=>typeMatch(m)),done=group.filter(m=>state(m)===2).length;
  lists.forEach((b,i)=>{setActive(b,i===list);if(i)b.querySelector('b').textContent=(geographic?data:group).filter(m=>state(m)===i).length});
  types.forEach(b=>{const i=Number(b.dataset.type);setActive(b,i===type);b.querySelector('b').textContent=data.filter(m=>typeMatch(m,i)&&photoOK(m)&&(!list||state(m)===list)&&(!country.value||country.value===m.country)&&(!city.value||city.value===m.city)).length});
  lists[1].firstChild.textContent=want()+' ';
  $('#progress').textContent='Уже был · '+done+' из '+group.length;
  $('#bar').max=group.length||1;$('#bar').value=done;
  $('#stats').textContent=routes?fmt(group.reduce((sum,m)=>sum+m.km,0))+' км всего':plural(unique(group.map(m=>m.city)).length,'город','города','городов');
 }
 const distanceKey=m=>m.km<5?'short':m.km<15?'medium':'long';
 function filterPlaces(){
  const search=clean(query.value),nation=country.value,town=city.value;
  const detail=distance||(type===0&&meal);
  const picked=detail?.value||'';
  const countryTotals=new Map(),cityTotals=new Map(),detailTotals=new Map();
  function add(totals,key){
   totals.set('',(totals.get('')||0)+1);
   if(key)totals.set(key,(totals.get(key)||0)+1);
  }
  // Numbers describe the full result of choosing an option, regardless of pagination.
  const matches=data.filter(m=>{
   if(!typeMatch(m)||!photoOK(m)||(list?state(m)!==list:unseen.checked&&state(m)===2))return false;
   if(search&&!m.search.includes(search))return false;
   const key=distance?distanceKey(m):String(m.meal);
   const detailMatch=!picked||picked===key;
   // A country change clears the city, so count every city in each country.
   if(detailMatch)add(countryTotals,m.country);
   if(nation&&nation!==m.country)return false;
   if(detailMatch)add(cityTotals,m.city);
   if(town&&town!==m.city)return false;
   if(detail)add(detailTotals,key);
   return detailMatch;
  });
  updateFilterOptions(country,countryTotals,availableCount(countryTotals));
  updateFilterOptions(city,cityTotals,availableCount(cityTotals));
  if(detail)updateFilterOptions(detail,detailTotals,distance?detailTotals.get(''):availableCount(detailTotals));
  return matches;
 }
 function fillCountries(){
  const value=country.value;
  const values=unique(data.filter(m=>typeMatch(m)).map(m=>m.country));
  country.replaceChildren(new Option('Все страны',''),...values.map(v=>new Option(v,v)));
  if(values.includes(value))country.value=value;
  fillCities();
 }
 function fillCities(){
  const value=city.value;
  const values=unique(data.filter(m=>typeMatch(m)&&(!country.value||m.country===country.value)).map(m=>m.city));
  city.replaceChildren(new Option('Все города',''),...values.map(v=>new Option(v,v)));
  if(values.includes(value))city.value=value;
  city.disabled=!values.length;
 }
 function render(){
  const s=distance?.value||'';
  const within=m=>photoOK(m)&&(!meal||m.type!==0||!meal.value||Number(meal.value)===m.meal)&&(!country.value||country.value===m.country)&&(!s||s===distanceKey(m));
  listed=filterPlaces();
  const sort=order.value;
  listed.sort((a,b)=>(sort==='kmDesc'?b.km-a.km:sort==='city'?sortRu(a.city||a.country,b.city||b.country):sort==='name'?0:(a[sort]??Infinity)-(b[sort]??Infinity))||sortRu(a.name,b.name));
  counts();
  $('.only').hidden=list!==0;
  $('#reset').disabled=!(query.value||city.value||country.value||s||meal?.value||unseen.checked||withPhoto?.checked||archived?.checked||order.selectedIndex);
  $('#resultsTitle').textContent=[art?'Куда сходим?':routes?(type?'Куда поедем?':'Куда пойдём?'):['Где поедим?','Что посмотрим?','Где погуляем?','Куда заглянем?','Где остановимся?'][type],want(),'Уже был'][list];
  $('#total').textContent=routes?plural(listed.length,'маршрут','маршрута','маршрутов'):isFood?plural(listed.length,'заведение','заведения','заведений'):plural(listed.length,'место','места','мест');
  $('#random').disabled=!listed.some(m=>!m.closed);
  $('.rows').hidden=!listed.length;
  $('.rows').replaceChildren(...listed.slice(0,limit).map(row));
  $('#more').hidden=listed.length<=limit;
  $('.empty').hidden=!!listed.length;
  if(!listed.length){
   const emptyList=list&&!data.some(m=>typeMatch(m)&&state(m)===list);
   $('.empty p').textContent=emptyList?(list===1?'Отметь сердечком то, что хочется сохранить.':'Отметь галочкой, где уже был.'):'По этим условиям ничего не нашлось.';
   $('.empty button').textContent=emptyList?'К полному списку':'Сбросить фильтры';
   $('.empty button').onclick=()=>{if(emptyList)list=0;reset()};
   const search=clean(query.value);
   const other=data.find(m=>available(m)&&!typeMatch(m)&&(!list||state(m)===list)&&(!city.value||city.value===m.city)&&within(m)&&(list||!unseen.checked||state(m)!==2)&&(!search||m.search.includes(search)));
   if(other&&!emptyList){
    $('.empty button').textContent=types.find(b=>+b.dataset.type===other.type).firstChild.textContent.trim();
    $('.empty button').onclick=()=>{switchType(other.type)};
   }
  }
 }
 function switchType(next){
  type=next;
  if(geographic)setPlaceTab();
  fillCountries();
  update();
 }
 function update(){limit=30;render()}
 function reset(){if(meal)meal.value='';if(geographic)setPlaceTab();if(withPhoto)withPhoto.checked=false;if(archived)archived.checked=false;if(distance)distance.value='';country.value=query.value=city.value='';order.selectedIndex=0;unseen.checked=false;fillCountries();update()}
 function goToCatalog(){if($('main').getBoundingClientRect().top>innerHeight*.62)$('main').scrollIntoView()}
 function ready([items,media]){
  data=items.map(x=>{
   let m;
   if(art){const [name,country,city,category,site]=x;m={name,country,city,category,site,type:['','Музей','Галерея','Арт-центр'].indexOf(category)}}
   else if(routes)m={...x,type:x.type==='walk'?0:1,category:x.type==='walk'?'Пешком':'На велосипеде'};
   else if(x.length===6){
    const [name,country,city,category,note,site]=x;
    m={name,country,city,category,note,site,type:category==='Архитектура'?1:category==='Парк'?2:category==='Отель'?4:3};
   }
   else{
    const [name,where,category,extra={}]=x;
    m={...extra,name,city:(extra.country||countries[where])?where:'',country:extra.country||countries[where]||where,category,type:0,meal:category==='Ресторан'?1:category==='Пекарня'?2:category==='Бар'?3:['Рынок','Фуд-корт'].includes(category)?4:0};
   }
   if(!routes)Object.assign(m,media[m.name+'|'+m.city]||{});
   if(geographic && !(id(m) in marks)){
    const oldKeys=[];
    if(isPlaces&&m.type>=3)oldKeys.push(...['Архитектура','Парк'].map(category=>id({...m,category})));
    if(m.oldCity!==undefined)oldKeys.push(id({...m,city:m.oldCity}));
    if(m.alias)oldKeys.push(id({...m,name:m.alias}));
    const prev=oldKeys.map(k=>marks[k]||0);
    if(prev.some(Boolean)){
     marks[id(m)]=Math.max(...prev);
     oldKeys.forEach(k=>delete marks[k]);
     save(marksKey,marks);
    }
   }
   m.search=clean([m.name,m.alias,m.city,m.country,m.category,m.note,m.name.includes('Akademie')?'Academy of Arts':''].filter(Boolean).join(' '));return m
  });
  if(meal){
   $('#placeCount').textContent=plural(data.filter(m=>!m.closed).length,'заведение','заведения','заведений')+' из закладок Леонида в Google Картах';
   meal.onchange=update;
  }
  lists.forEach((b,i)=>b.onclick=()=>{list=i;if(i&&!data.some(m=>typeMatch(m)&&state(m)===i))type=data.find(m=>state(m)===i)?.type??type;reset();goToCatalog()});
  types.forEach(b=>b.onclick=()=>switchType(Number(b.dataset.type)));
  $('#random').onclick=()=>{
   const choices=listed.filter(m=>!m.closed);
   let pool=choices.filter(m=>list===2||state(m)!==2);
   if(!pool.length)pool=choices;
   if(pool.length>1)pool=pool.filter(m=>m!==lastPick);
   if(pool.length){lastPick=pool[Math.floor(Math.random()*pool.length)];show(lastPick)}
  };
  $('#more').onclick=()=>{limit+=30;render()};
  $('form').onreset=e=>{e.preventDefault();reset()};
  $('form').onsubmit=e=>{e.preventDefault();query.blur();$('.results').scrollIntoView()};
  query.oninput=city.onchange=order.onchange=unseen.onchange=update;
  country.onchange=()=>{city.value='';fillCities();update()};
  if(withPhoto)withPhoto.onchange=update;
  if(distance)distance.onchange=update;
  if(archived)archived.onchange=()=>{fillCountries();update()};
  $('#backFilters').onclick=()=>{$('main').scrollIntoView();query.focus({preventScroll:true})};
  window.addEventListener('scroll',()=>$('#backFilters').hidden=$('form').getBoundingClientRect().bottom>0,{passive:true});
  window.addEventListener('storage',e=>{if(e.key===prefKey){prefs=load(prefKey);style()}if(e.key===marksKey){marks=load(marksKey);render()}});
  const item=new URLSearchParams(location.search).get('item');
  const selected=item&&data.find(m=>m.name+'|'+m.city===item);
  if(selected)type=selected.type;
  reset();
  if(selected){
   show(selected);
   details.addEventListener('close',()=>{
    const url=new URL(location.href);
    url.searchParams.delete('item');
    history.replaceState(null,'',url);
   },{once:true});
  }
 }
 const read=path=>fetch(path).then(r=>{if(!r.ok)throw Error();return r.json()});
 const collection=art?read('museums.json?v=11'):routes?read('trails.json?v=16'):isPlaces?read('landmarks.json?v=11'):read('cafes.json?v=18');
 Promise.all([collection,routes?{}:read('venue-media.json?v=18').catch(()=>({}))]).then(ready).catch(()=>{
  $('#total').textContent='Нет связи';
  $('.empty').hidden=false;$('.empty p').textContent='Не удалось загрузить список.';
  $('.empty button').textContent='Повторить';$('.empty button').onclick=()=>location.reload();
 });
})();
