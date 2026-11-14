import { layoutFor } from './strip-layouts.js';
export function stripDraft(draft) {
  const count=Math.max(1,Math.min(6,draft.stripCount||draft.shots?.length||2));
  return draft.stripEdit ||= {slots:Array.from({length:count},(_,i)=>draft.shots?.[i]||null),aside:[],history:[]};
}
export function reconcileStrip(draft) {
  const edit=stripDraft(draft),shots=draft.shots||[],known=new Map(shots.map(s=>[s.id,s]));
  edit.slots=edit.slots.map(s=>s&&known.get(s.id)||null);
  for(const shot of shots)if(!edit.slots.some(s=>s?.id===shot.id)){
    const empty=edit.slots.indexOf(null);if(empty>=0)edit.slots[empty]=shot;else if(edit.slots.length<6)edit.slots.push(shot);
  }
  const target=Math.max(shots.length,draft.stripCount||1);
  if(edit.slots.length>target){const filled=edit.slots.filter(Boolean);edit.slots=Array.from({length:target},(_,i)=>filled[i]||null);}
  while(edit.slots.length<target)edit.slots.push(null);
  draft.stripCount=edit.slots.length;
}
export function stripModel(draft,max=6) {
  const edit=stripDraft(draft);
  const snapshot=()=>({slots:[...edit.slots],aside:[...edit.aside],count:draft.stripCount,layout:draft.stripLayout,frame:draft.frame,look:draft.look,onPhoto:draft.onPhoto});
  const change=fn=>{edit.history.push(snapshot());if(edit.history.length>30)edit.history.shift();fn();sync();};
  function sync(){draft.stripCount=edit.slots.length;draft.stripLayout=layoutFor(draft.stripCount,draft.stripLayout).id;draft.shots=edit.slots.filter(Boolean);draft.photos=draft.shots.map(s=>s.url);}
  sync();
  return {draft,edit,sync,get complete(){return edit.slots.every(Boolean);},
    count(n,ids){
      if(!Number.isInteger(n)||n<1||n>max)throw new Error('invalid_count');
      const filled=edit.slots.filter(Boolean);
      if(n<filled.length&&!ids)return false;
      if(ids&& (ids.length!==Math.min(n,filled.length)||new Set(ids).size!==ids.length||ids.some(id=>!filled.some(s=>s.id===id))))throw new Error('invalid_selection');
      change(()=>{
        if(n>=edit.slots.length){while(edit.slots.length<n)edit.slots.push(null);}
        else {const chosen=ids?filled.filter(s=>ids.includes(s.id)):filled;edit.aside.push(...filled.filter(s=>!chosen.includes(s)));edit.slots=Array.from({length:n},(_,i)=>chosen[i]||null);}
      });return true;
    },
    set(key,value){if(!['frame','stripLayout','look','onPhoto'].includes(key))throw new Error('invalid_field');change(()=>{draft[key]=value;});},
    replace(index,url){if(index<0||index>=edit.slots.length||!url)throw new Error('invalid_cell');change(()=>{if(edit.slots[index])edit.aside.push(edit.slots[index]);edit.slots[index]={id:crypto.randomUUID(),url};});},
    remove(index){if(!edit.slots[index])return;change(()=>{edit.aside.push(edit.slots[index]);edit.slots[index]=null;});},
    move(index,delta){const next=index+delta;if(index<0||next<0||index>=edit.slots.length||next>=edit.slots.length)return;change(()=>{[edit.slots[index],edit.slots[next]]=[edit.slots[next],edit.slots[index]];});},
    putBack(id){const shot=edit.aside.find(s=>s.id===id);if(!shot)return false;const empty=edit.slots.indexOf(null);if(empty<0&&edit.slots.length>=max)return false;change(()=>{edit.aside=edit.aside.filter(s=>s.id!==id);if(empty>=0)edit.slots[empty]=shot;else edit.slots.push(shot);});return true;},
    removeAside(id){if(edit.aside.some(s=>s.id===id))change(()=>{edit.aside=edit.aside.filter(s=>s.id!==id);});},
    undo(){const old=edit.history.pop();if(!old)return false;edit.slots=old.slots;edit.aside=old.aside;Object.assign(draft,{stripCount:old.count,stripLayout:old.layout,frame:old.frame,look:old.look,onPhoto:old.onPhoto});sync();return true;}
  };
}
