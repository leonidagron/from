// A geographic or categorical "all" label counts choices. Each specific option
// counts results. A range filter (distance) counts routes even when unrestricted.
function availableCount(totals,accept=()=>true){
 let n=0;
 for(const [key,hits] of totals)if(key!=='' && hits>0 && accept(key))n++;
 return n;
}
function updateFilterOptions(select,totals,allCount=totals.get('')??0){
 const countFor=value=>value===''?allCount:(totals.get(value)??0);
 for(const option of select.options){
  const label=option.dataset.baseLabel??(option.dataset.baseLabel=option.textContent);
  const text=label+' · '+countFor(option.value);
  if(option.textContent!==text)option.textContent=text;
 }
 const option=select.selectedOptions[0];
 if(!option)return;
 let label=select.nextElementSibling;
 if(!label||!label.classList.contains('counted-value')){
  label=document.createElement('span');
  label.className='counted-value';
  label.setAttribute('aria-hidden','true');
  label.append(document.createElement('b'),document.createElement('small'));
  select.after(label);
  select.parentElement.classList.add('counted');
 }
 label.firstChild.textContent=option.dataset.baseLabel;
 label.lastChild.textContent=String(countFor(option.value));
}
