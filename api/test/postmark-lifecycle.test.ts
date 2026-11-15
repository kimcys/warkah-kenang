import {afterEach,describe,it,expect,vi} from 'vitest';
vi.mock('../../src/lib/dom.js',()=>({h:()=>({style:{setProperty:()=>{}},dataset:{},classList:{add:()=>{}},querySelector:()=>({style:{}}),addEventListener:()=>{},remove:()=>{}})}));
vi.mock('../../src/lib/motion.js',()=>({reducedMotion:()=>false}));
vi.mock('../../src/lib/sound.js',()=>({play:vi.fn()}));
import{play}from'../../src/lib/sound.js';import{postmarkSend,SEND_MS,SEND_STEPS}from'../../src/lib/postmark-send.js';
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.clearAllMocks();});
const setup=()=>{vi.useFakeTimers();vi.stubGlobal('innerWidth',390);vi.stubGlobal('innerHeight',844);return postmarkSend({});};
describe('protected receipt sounds retain timings and stop on skip',()=>{
 it('keeps normal stamp/drop and the existing finish time',async()=>{const s=setup();s.run();await vi.advanceTimersByTimeAsync(699);expect(play).not.toHaveBeenCalled();await vi.advanceTimersByTimeAsync(1);expect(play).toHaveBeenCalledWith('stamp');await vi.advanceTimersByTimeAsync(1130);expect(play).toHaveBeenCalledWith('plop');await vi.advanceTimersByTimeAsync(70);await s.done;expect(SEND_MS).toBe(1900);expect(SEND_STEPS).toEqual([[1,0],['b',260],[2,700],[3,1350]]);});
 it('cancels the nested drop sound after abandoning the drop phase',async()=>{const s=setup();s.run();await vi.advanceTimersByTimeAsync(1400);s.skip();await vi.advanceTimersByTimeAsync(1000);expect(play).toHaveBeenCalledExactlyOnceWith('stamp');});
 it('skipping before the receipt stamp cancels both optional sounds',async()=>{const s=setup();s.run();await vi.advanceTimersByTimeAsync(200);s.skip();await vi.runAllTimersAsync();expect(play).not.toHaveBeenCalled();});
});
