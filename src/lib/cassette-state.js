// Actual HTMLMediaElement state is authoritative; no decorative/optimistic playback.
export function cassetteState(media,{requested=false,buffering=false,failed=false,available=true}={}){
 if(!available)return'unavailable';if(failed||media.error)return'error';if(media.ended)return'ended';
 if(requested||(!media.paused&&(buffering||media.readyState<3)))return'loading';
 if(media.paused)return media.currentTime>0?'paused':'stopped';return'playing';
}
export const audioTime=seconds=>Number.isFinite(seconds)&&seconds>=0?`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`:'—:—';
export const audioDuration=media=>Number.isFinite(media.duration)&&media.duration>0?media.duration:null;
