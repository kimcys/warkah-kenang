import {test} from 'node:test';
import assert from 'node:assert/strict';
import {celebrationStyle,CELEBRATION_STYLES} from '../src/lib/marketing-cultures.js';
test('presentation choices stay within their selected culture, with safe legacy defaults',()=>{
 const state={culture:'unknown',events:{}};
 assert.equal(celebrationStyle(state).culture.id,'malay');
 for(const culture of CELEBRATION_STYLES){state.culture=culture.id;state.events[culture.id]='unknown';assert.equal(celebrationStyle(state).event[0],culture.events[0][0]);for(const[id]of culture.events){state.events[culture.id]=id;assert.equal(celebrationStyle(state).event[0],id);}}
 assert.equal(CELEBRATION_STYLES.find(c=>c.id==='chinese').demo,'chinese');assert.equal(CELEBRATION_STYLES.find(c=>c.id==='indian').demo,'indian');
});
test('each culture retains its own event choice without creating or mutating event data',()=>{
 const state={culture:'malay',events:{malay:'reception',chinese:'tea',indian:'engagement'}},before=structuredClone(state);
 assert.equal(celebrationStyle(state).festive,true);state.culture='chinese';assert.equal(celebrationStyle(state).festive,false);assert.equal(celebrationStyle(state).event[0],'tea');state.culture='indian';assert.equal(celebrationStyle(state).event[0],'engagement');state.culture='malay';assert.deepEqual(state,before);
});
