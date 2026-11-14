import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureSession, draftFor, keepDraft, restoreDraft, clearDraft, receiveDraft, captureOperations, wait } from '../../src/lib/capture-session.js';
import { cameraSource } from '../../src/lib/camera-source.js';
import { startRecording, captureBoomerang } from '../../src/lib/media.js';
import { runCountdown } from '../../src/lib/countdown.js';
const fresh = () => captureSession(crypto.randomUUID(), {name:'林 தமிழ்',photos:[],type:'photo',frame:'polaroid',timer:0});
const track = (kind='video') => ({kind,readyState:'live',onended:null,stop:vi.fn(function(this:any){this.readyState='ended';})});
const stream = (...tracks:any[]) => ({getTracks:()=>tracks,getVideoTracks:()=>tracks.filter(t=>t.kind==='video'),getAudioTracks:()=>tracks.filter(t=>t.kind==='audio')});
const deferred = () => {let resolve!: (v:any)=>void,reject!:(e:any)=>void;const promise=new Promise<any>((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};};
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
describe('session capture drafts',()=>{
 it('retains stable shot IDs, independent frames and native captions/names across mode and language remounts',()=>{
  const s=fresh();restoreDraft(s,'photo','polaroid');Object.assign(s.state,{photos:['data:a'],message:'Kapsyen 林',name:'தமிழ்',clientId:'same'});keepDraft(s,s.state);
  const id=s.drafts.photo.shots[0].id;
  restoreDraft(s,'strip','strip-film');Object.assign(s.state,{photos:['data:b','data:c'],stripCount:4,message:'jalur'});keepDraft(s,s.state);
  restoreDraft(s,'video','marun');Object.assign(s.state,{blob:new Blob(['clip']),message:'caption',captions:'subtitles'});keepDraft(s,s.state);
  restoreDraft(s,'photo','minimal');expect(s.state.frame).toBe('polaroid');expect(s.state.message).toBe('Kapsyen 林');expect(s.state.clientId).toBe('same');keepDraft(s,s.state);expect(s.drafts.photo.shots[0].id).toBe(id);
  expect(captureSession(crypto.randomUUID(),{})).not.toBe(s);
  restoreDraft(s,'video','none');expect(s.state.frame).toBe('marun');expect(s.state.message).toBe('caption');expect(s.state.captions).toBe('subtitles');
  expect(s.drafts.strip.shots).toHaveLength(2);expect(s.drafts.strip.stripCount).toBe(4);
 });
 it('gives identical-looking shots distinct stable source identities',()=>{
  const s=fresh();Object.assign(s.state,{photos:['same','same']});keepDraft(s,s.state);const ids=s.drafts.photo.shots.map((shot:any)=>shot.id);expect(new Set(ids).size).toBe(2);keepDraft(s,s.state);expect(s.drafts.photo.shots.map((shot:any)=>shot.id)).toEqual(ids);
 });
 it('isolates events, clears only the explicit mode, and never restores a received draft on cleanup',()=>{
  const a=fresh(),b=fresh();Object.assign(a.state,{photos:['a'],clientId:'received'});keepDraft(a,a.state);draftFor(a,'strip','strip-sage');clearDraft(a,'strip');expect(a.drafts.photo.shots).toHaveLength(1);expect(b.drafts.photo).toBeUndefined();
  a.sentClientId='received';clearDraft(a,'photo');keepDraft(a,a.state);expect(a.drafts.photo).toBeUndefined();a.state.captureReceived=true;a.state.clientId=null;keepDraft(a,a.state);expect(a.drafts.photo).toBeUndefined();
 });
 it('a late submission receipt cannot clear a newer draft or change its active view',()=>{
  const s=fresh();Object.assign(s.state,{photos:['new photo'],clientId:'new'});keepDraft(s,s.state);s.view='camera';expect(receiveDraft(s,'photo','old')).toBe(false);expect(s.drafts.photo.shots).toHaveLength(1);expect(s.view).toBe('camera');expect(receiveDraft(s,'photo','new')).toBe(true);expect(s.drafts.photo).toBeUndefined();s.state.clientId=null;keepDraft(s,s.state);expect(s.drafts.photo).toBeUndefined();
 });
 it('invalidates late callbacks and cancels pending waits without affecting the next operation',async()=>{
  vi.useFakeTimers();const ops=captureOperations(),old=ops.begin('countdown'),waiting=wait(1000,old.signal);const rejected=expect(waiting).rejects.toMatchObject({name:'AbortError'});
  const next=ops.begin('recording');await rejected;await vi.advanceTimersByTimeAsync(1200);expect(old.valid()).toBe(false);expect(next.valid()).toBe(true);ops.finish(old);expect(ops.current).toBe(next);ops.cancel();expect(next.valid()).toBe(false);
 });
 it('countdown cancellation hides the counter and prevents shutter completion',async()=>{
  vi.useFakeTimers();const c=new AbortController(),el={hidden:true,textContent:''},tick=vi.fn();const p=runCountdown(3,el,{signal:c.signal,onTick:tick});const rejected=expect(p).rejects.toMatchObject({name:'AbortError'});c.abort();await rejected;await vi.advanceTimersByTimeAsync(5000);expect(el.hidden).toBe(true);expect(tick.mock.calls).toEqual([[3]]);
 });
});
describe('camera ownership and permissions',()=>{
 it('reuses video across modes, requests audio only for video, releases mic on leaving video and releases all on dispose',async()=>{
  const video=track(),audio=track('audio'),getUserMedia=vi.fn().mockResolvedValueOnce(stream(video)).mockResolvedValueOnce(stream(audio));
  vi.stubGlobal('MediaStream',class {tracks:any[];constructor(t:any[]){this.tracks=t;}getTracks(){return this.tracks;}getVideoTracks(){return this.tracks.filter(t=>t.kind==='video');}});
  const source=cameraSource({getUserMedia});await source.ensure('user');await source.ensure('user');expect(getUserMedia).toHaveBeenCalledTimes(1);await source.ensure('user',true);expect(getUserMedia.mock.calls[1][0]).toEqual({video:false,audio:true});await source.ensure('user');expect(audio.stop).toHaveBeenCalledOnce();expect(video.stop).not.toHaveBeenCalled();source.dispose();expect(video.stop).toHaveBeenCalledOnce();
 });
 it('denied microphone retains camera for photo, with no silent video success',async()=>{
  const video=track(),getUserMedia=vi.fn().mockResolvedValueOnce(stream(video)).mockRejectedValueOnce(Object.assign(new Error('blocked'),{name:'NotAllowedError'})),source=cameraSource({getUserMedia});
  await expect(source.ensure('user',true)).rejects.toMatchObject({name:'NotAllowedError'});expect(source.video).toBeTruthy();await source.ensure('user');expect(video.stop).not.toHaveBeenCalled();source.dispose();
 });
 it('releases a late permission result after disposal and guards late facing requests',async()=>{
  const first=deferred(),second=deferred(),a=track(),b=track(),getUserMedia=vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise),source=cameraSource({getUserMedia});
  const p=source.ensure('user'),q=source.ensure('environment');const rp=expect(p).rejects.toMatchObject({name:'AbortError'}),rq=expect(q).rejects.toMatchObject({name:'AbortError'});source.dispose();first.resolve(stream(a));second.resolve(stream(b));await Promise.all([rp,rq]);expect(a.stop).toHaveBeenCalledOnce();expect(b.stop).toHaveBeenCalledOnce();expect(source.video).toBeNull();
 });
 it('does not let an old microphone prompt attach after switching to photo',async()=>{
  const mic=deferred(),video=track(),audio=track('audio'),getUserMedia=vi.fn().mockResolvedValueOnce(stream(video)).mockReturnValueOnce(mic.promise),source=cameraSource({getUserMedia});
  const recording=source.ensure('user',true);await vi.waitFor(()=>expect(getUserMedia).toHaveBeenCalledTimes(2));const stale=expect(recording).rejects.toMatchObject({name:'AbortError'});await source.ensure('user');mic.resolve(stream(audio));await stale;expect(audio.stop).toHaveBeenCalledOnce();expect(video.stop).not.toHaveBeenCalled();source.dispose();
 });
});
class Recorder {
 static isTypeSupported(){return true;}
 state='inactive';mimeType='video/webm';onstop:any;onerror:any;ondataavailable:any;
 start(){this.state='recording';} stop(){this.state='inactive';}
}
function recorderEnv(){vi.stubGlobal('window',{MediaRecorder:Recorder});vi.stubGlobal('MediaRecorder',Recorder);}
describe('recording helpers',()=>{
 it('returns actual nonempty chunks with a normalized MIME and rejects empty recording',async()=>{
  recorderEnv();const r=startRecording(stream() as any);r.recorder.ondataavailable({data:new Blob(['real'])});r.recorder.onstop();expect((await r.done).blob.size).toBe(4);
  const empty=startRecording(stream() as any);const p=expect(empty.done).rejects.toThrow('Empty recording');empty.recorder.onstop();await p;
 });
 it('rejects encoder error, clears ticking and ignores late completion',async()=>{
  vi.useFakeTimers();recorderEnv();const tick=vi.fn(),r=startRecording(stream() as any,{onTick:tick}),late=r.recorder.onstop;const p=expect(r.done).rejects.toThrow('encoder failed');r.recorder.onerror({error:new Error('encoder failed')});await p;late();await vi.advanceTimersByTimeAsync(3000);expect(tick).not.toHaveBeenCalled();expect(r.recorder.state).toBe('inactive');
 });
 it('rejects cancellation and never resolves a late recorder callback',async()=>{
  recorderEnv();const c=new AbortController(),r=startRecording(stream() as any,{signal:c.signal}),late=r.recorder.onstop,p=expect(r.done).rejects.toMatchObject({name:'AbortError'});c.abort();await p;late();expect(r.recorder.state).toBe('inactive');expect(r.recorder.ondataavailable).toBeNull();
 });
 it('stops at the event duration limit and fails honestly when boomerang camera is not ready',async()=>{
  vi.useFakeTimers();recorderEnv();const r=startRecording(stream() as any,{maxSeconds:1});await vi.advanceTimersByTimeAsync(1100);expect(r.recorder.state).toBe('inactive');r.recorder.ondataavailable({data:new Blob(['file'])});r.recorder.onstop();await r.done;
  await expect(captureBoomerang({videoWidth:0,videoHeight:0})).rejects.toThrow('Camera is not ready');
 });
});
