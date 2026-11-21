import{h,icon}from'./dom.js';import{t,getLang}from'./i18n.js';import{cassetteArt}from'./cassette-art.js';import{cassetteState,audioDuration,audioTime}from'./cassette-state.js';
const labels={stopped:'Sedia dimainkan',paused:'Audio dihentikan',playing:'Memainkan nota suara',loading:'Memuatkan audio…',ended:'Audio selesai',error:'Audio tidak dapat dimainkan. Cuba lagi atau gunakan kawalan pelayar.',unavailable:'Audio belum tersedia'};
/** One genuine audio element, including the expandable native controls. dispose on replacement/route exit. */
export function cassettePlayer({src='',name='',audio=null,preload='metadata',sources=[]}={}){
 const media=audio||h('audio',{preload:'metadata'});if(src)media.src=src;media.controls=true;media.preload=preload;if(sources.length){media.removeAttribute('src');for(const source of sources)media.append(h('source',{src:source.src,type:source.type}));}media.setAttribute('aria-label',t('Nota suara'));
 let disposed=false,revision=0,requested=false,buffering=false,failure='',lastState='',finalDuration=null,observer,onScreen=true;
 const scope=new AbortController(),art=cassetteArt({name});
 const primary=h('button',{type:'button',class:'wk-cassette-play'}),stop=h('button',{type:'button',class:'wk-cassette-stop','aria-label':t('Hentikan dan kembali ke mula'),onclick:()=>pause(true)},icon('stop'),h('span',{},t('Hentikan')));
 const mute=h('button',{type:'button',class:'wk-cassette-mute'}),elapsed=h('span',{},'0:00'),total=h('span',{},'—:—');
 const seek=h('input',{type:'range',min:0,max:1,step:.1,value:0,disabled:true,'aria-label':t('Kedudukan main balik')});
 const status=h('p',{class:'wk-cassette-status',role:'status'}),volume=h('input',{type:'range',min:0,max:1,step:.05,value:1,'aria-label':t('Kelantangan audio')});
 const native=h('details',{class:'wk-cassette-native'},h('summary',{},t('Kawalan audio pelayar')),media);
 const sound=h('details',{class:'wk-cassette-sound'},h('summary',{},t('Tetapan bunyi')),volume);
 const root=h('section',{class:'wk-cassette-player',role:'group','aria-label':name?`${t('Nota suara')} · ${name}`:t('Nota suara'),'data-state':'stopped','data-onscreen':'true'},art.el,
 h('div',{class:'wk-cassette-timeline'},seek,h('div',{class:'wk-cassette-times'},elapsed,total)),
 h('div',{class:'wk-cassette-controls'},primary,stop,mute),status,h('div',{class:'wk-cassette-options'},sound,native));
 const knownDuration=()=>audioDuration(media)||finalDuration;
 function sync(){if(disposed)return;const available=Boolean(media.getAttribute('src')||media.currentSrc||media.querySelector('source[src]'));const state=cassetteState(media,{requested,buffering,failed:Boolean(failure),available});root.dataset.state=state;const running=state==='playing'||state==='loading';
 primary.replaceChildren(icon(running?'pause':'play'),h('span',{},(running?(getLang()==='en'?'Pause':t('Hentikan')):t('Main'))));primary.setAttribute('aria-label',(running?(getLang()==='en'?'Pause voice note':t('Hentikan nota suara')):t('Main nota suara')));primary.setAttribute('aria-busy',String(state==='loading'));primary.disabled=!available;
 stop.disabled=!available||(!running&&media.currentTime===0);mute.disabled=!available;mute.replaceChildren(icon(media.muted?'soundOff':'sound'));mute.setAttribute('aria-label',t(media.muted?'Nyahsenyap audio':'Senyapkan audio'));mute.setAttribute('aria-pressed',String(media.muted));
 elapsed.textContent=audioTime(media.currentTime);const duration=knownDuration();total.textContent=audioTime(duration??NaN);seek.disabled=!duration;seek.max=String(duration||1);if(document.activeElement!==seek)seek.value=String(Math.min(media.currentTime,duration||0));seek.setAttribute('aria-valuetext',`${audioTime(media.currentTime)} / ${audioTime(duration??NaN)}`);volume.value=String(media.volume);
 if(state!==lastState){status.textContent=failure||(state==='paused'&&getLang()==='en'?'Audio paused':t(labels[state]));lastState=state;}
 }
 function pause(reset=false){revision++;requested=false;buffering=false;media.pause();if(reset)try{media.currentTime=0;}catch{}sync();}
 async function toggle(){if(disposed)return;if(requested||!media.paused){pause();return;}const token=++revision;failure='';if(media.error){media.load();}if(media.ended)try{media.currentTime=0;}catch{}requested=true;sync();try{await media.play();if(disposed){media.pause();return;}if(token!==revision)return;requested=false;sync();}catch{if(disposed||token!==revision)return;requested=false;buffering=false;failure=t(labels.error);sync();}}
 primary.addEventListener('click',toggle,{signal:scope.signal});
 mute.addEventListener('click',()=>{media.muted=!media.muted;sync();},{signal:scope.signal});
 volume.addEventListener('input',()=>{media.volume=Math.max(0,Math.min(1,Number(volume.value)));if(media.volume>0)media.muted=false;sync();},{signal:scope.signal});
 seek.addEventListener('input',()=>{const duration=knownDuration();if(duration)try{media.currentTime=Math.max(0,Math.min(duration,Number(seek.value)));}catch{}sync();},{signal:scope.signal});
 for(const event of['loadedmetadata','durationchange','timeupdate','volumechange','pause','canplay','seeked','progress'])media.addEventListener(event,()=>{if(['canplay','seeked'].includes(event))buffering=false;if(event==='pause'){revision++;requested=false;buffering=false;}sync();},{signal:scope.signal});
 media.addEventListener('playing',()=>{requested=false;buffering=false;failure='';sync();},{signal:scope.signal});
 media.addEventListener('waiting',()=>{buffering=true;sync();},{signal:scope.signal});
 media.addEventListener('ended',()=>{requested=false;buffering=false;if(!audioDuration(media)&&media.currentTime>0)finalDuration=media.currentTime;sync();},{signal:scope.signal});
 media.addEventListener('error',()=>{requested=false;buffering=false;failure=t(labels.error);sync();},{signal:scope.signal});
 media.addEventListener('loadstart',()=>{finalDuration=null;failure='';sync();},{signal:scope.signal});
 // Respect one-at-a-time playback with legacy players and videos as well as other cassettes.
 document.addEventListener('play',e=>{if(e.target!==media&&!media.paused)pause();},{capture:true,signal:scope.signal});
 document.addEventListener('visibilitychange',()=>{root.dataset.onscreen=String(onScreen&&!document.hidden);},{signal:scope.signal});
 observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(!disposed){onScreen=entries[0]?.isIntersecting!==false;root.dataset.onscreen=String(onScreen&&!document.hidden);}}):null;observer?.observe(root);
 function dispose(){if(disposed)return;disposed=true;revision++;requested=false;scope.abort();observer?.disconnect();root.dataset.state='stopped';root.dataset.onscreen='false';root.inert=true;media.pause();}
 root.cleanup=dispose;sync();return{el:root,media,pause:()=>pause(),update:patch=>{art.update(patch);if(patch?.name!==undefined)root.setAttribute('aria-label',patch.name?`${t('Nota suara')} · ${patch.name}`:t('Nota suara'));},dispose};
}
