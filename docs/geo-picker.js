(() => {
 'use strict';
 // The catalog owns the select values. Only the drawn controls are presented.
 let openPicker;
 window.geoPicker=select=>{
  const label=select.getAttribute('aria-label');
  const box=document.createElement('div'), trigger=document.createElement('button');
  const panel=document.createElement('div'), input=document.createElement('input'), list=document.createElement('div');
  select.before(box);box.className='picker';box.append(select,trigger);select.hidden=true;
  panel.className='pick-panel';list.className='pick-list';panel.hidden=true;
  trigger.type='button';trigger.className='pick-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-controls',list.id='choices-'+select.id);list.setAttribute('role','listbox');list.setAttribute('aria-label',label);
  input.type='text';input.autocomplete='off';input.placeholder=select.id==='country'?'Найти страну':'Найти город';
  input.setAttribute('aria-label',input.placeholder);
  input.setAttribute('role','combobox');input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','true');
  panel.append(input,list);document.body.append(panel);
  const title=document.createElement('span'),count=document.createElement('b');
  trigger.append(title,count);
  let entries=[],point=0;
  const sync=()=>{
   const value=select.selectedOptions[0]?.textContent||label;
   const [name,n]=value.split(' · ');
   title.textContent=name;count.textContent=n||'';trigger.setAttribute('aria-label',label+' — '+value);
   trigger.title=value;
  };
  function close(focus=false){
   panel.hidden=true;trigger.setAttribute('aria-expanded','false');
   if(openPicker===close)openPicker=undefined;
   if(focus)trigger.focus({preventScroll:true});
  }
  function position(){
   if(panel.hidden)return;
   const r=trigger.getBoundingClientRect(),width=Math.min(innerWidth-24,Math.max(284,box.parentElement.clientWidth));
   const up=innerHeight-r.bottom<202&&r.top>r.height+200;
   panel.style.cssText='width:'+width+'px;left:'+Math.max(12,Math.min(innerWidth-width-12,box.parentElement.getBoundingClientRect().left))+'px;'+(up?'bottom:'+(innerHeight-r.top+6):'top:'+(r.bottom+6))+'px;max-height:'+Math.min(392,(up?r.top:innerHeight-r.bottom)-16)+'px';
  }
  function choose(n){
   if(!entries[n])return;
   select.value=entries[n].value;close(true);
   select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function highlight(i,scroll=true){
   const old=list.querySelector('.point');
   if(old)old.classList.remove('point');
   point=Math.max(0,Math.min(i,entries.length-1));
   const current=list.children[point];
   if(!entries.length){input.removeAttribute('aria-activedescendant');return}
   current.classList.add('point');input.setAttribute('aria-activedescendant',current.id);
   if(scroll)current.scrollIntoView({block:'nearest'});
  }
  function draw(){
   const normalize=s=>s.toLowerCase().replaceAll('ё','е');
   const q=normalize(input.value.trim());
   list.replaceChildren();entries=Array.from(select.options).filter(o=>!q||normalize(o.value).includes(q));
   entries.forEach((o,i)=>{
    const row=document.createElement('div'),details=o.textContent.split(' · ');
    row.id=list.id+'-'+i;row.setAttribute('role','option');row.setAttribute('aria-selected',String(o.selected));
    const value=document.createElement('b');value.textContent=details[1]||'';
    row.append(details[0],value);
    row.onpointermove=()=>highlight(i,false);row.onclick=()=>choose(i);
    list.append(row);
   });
   if(!entries.length)list.textContent='Ничего не найдено';
   highlight(entries.findIndex(o=>o.selected));
  }
  function open(){
   if(openPicker)openPicker();
   openPicker=close;trigger.setAttribute('aria-expanded','true');panel.hidden=false;
   input.value='';position();draw();input.focus({preventScroll:true});
  }
  trigger.onclick=()=>panel.hidden?open():close(true);
  trigger.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open()}};
  input.oninput=draw;
  input.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();close(true)}
   if(e.key==='Tab'){close(true)}
   if(e.key==='Enter'){e.preventDefault();choose(point)}
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();highlight(point+(e.key==='ArrowDown'?1:-1))}
  };
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!box.contains(e.target)&&!panel.contains(e.target))close()});
  window.addEventListener('resize',position);
  window.addEventListener('scroll',e=>{if(!panel.hidden&&!panel.contains(e.target))position()},{capture:true,passive:true});
  return {sync};
 };
})();
