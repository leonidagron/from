(()=>{
 const root=document.querySelector('#shelf');
 const pages=[
   ['Кино','movies.html','<path fill="currentColor" stroke="none" d="M6 4Q6 1 9 3L21 11Q23 12 21 13L9 21Q6 23 6 20Z"/>'],
   ['Еда и кофе','food.html','<path d="M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 10h2a3 3 0 0 1 0 6h-2M2 21h17M7 3v2m5-2v2"/>'],
   ['Места','places.html','<path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z"/>'],
   ['Маршруты','routes.html','<path d="M2 19 9 5l4 7 3-5 6 12ZM6 12l3 1 2-2"/>'],
   ['Музеи и галереи','art.html','<path d="M2 4H22V20H2ZM2 17L9 10 15 17 18 13 22 17M18 8a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0"/>'],
   ['Карта','map.html','<path d="M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17"/>'],
   ['SameDistance','https://samedistance-leonid.leonid-agron.chatgpt.site/','<path d="M8 5h9a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9"/><circle cx="5" cy="5" r="2.7"/><circle cx="19" cy="19" r="2.7"/>']
 ];
 const current=Math.max(0,pages.findIndex(([,href])=>location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/,'')===href.slice(0,-5)));
 const icon=(num)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">'+pages[num][2]+'</svg>';

 const panel=document.querySelector('#collections');
 const toggle=document.querySelector('#menuToggle');
 const settings=panel.querySelector('.prefs');
 root.innerHTML=pages.map(([name,href],i)=>'<a href="'+href+'" '+(href.startsWith('https://')?'target="_blank" rel="noopener noreferrer"':current===i?'aria-current="page"':'')+'>'+icon(i)+name+'</a>').join('');
 const show=visible=>{
  toggle.setAttribute('aria-expanded',String(visible));
  toggle.setAttribute('aria-label',visible?'Закрыть меню':'Меню');
  panel.hidden=!visible;
  if(!visible){settings.open=false}
  else panel.scrollTop=0;
 };
 toggle.addEventListener('click',()=>show(panel.hidden));
 const head=toggle.closest('header');
 document.addEventListener('click',e=>{if(!head.contains(e.target))show(false)});
 head.addEventListener('focusout',e=>{if(e.relatedTarget&&!head.contains(e.relatedTarget))show(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){show(false);toggle.focus({preventScroll:true})}});
 panel.querySelector('nav').addEventListener('click',e=>{
   if(e.target.closest('button')){
     show(false);
     document.getElementById('catalog').focus({preventScroll:true});
   }
 });
 settings.addEventListener('toggle',()=>{if(settings.open)panel.scrollTop=panel.scrollHeight});
})();
