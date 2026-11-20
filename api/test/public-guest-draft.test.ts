import {describe,it,expect} from 'vitest';
import {publicGuestDraft} from '../../src/lib/submission-contract.js';
import {memoryPresentation} from '../../src/lib/memory-presentation.js';

describe('public guest upload controls',()=>{
 for(const type of ['photo','strip','message','voice','video','boomerang']) {
  it(`makes a new ${type} draft public without altering the original or its identity`,()=>{
   const original={type,private:true,captions:'Legacy transcript',frame:'polaroid',clientId:'stable',message:'Keep this message'};
   const next=publicGuestDraft(original);
   expect(next.private).toBe(false);
   expect(next.clientId).toBe('stable');expect(next.message).toBe(original.message);
   expect(next.captions).toBe(['voice','video','boomerang'].includes(type)?'':original.captions);
   expect(next.frame).toBe(['video','boomerang'].includes(type)?'none':'polaroid');
   expect(original.private).toBe(true);expect(original.captions).toBe('Legacy transcript');expect(original.frame).toBe('polaroid');
  });
 }
 it('renders legacy clip metadata unframed without modifying stored metadata',()=>{
  for(const type of ['video','boomerang']) {
   const original={type,frame:'custom',private:true};
   expect(memoryPresentation(original).frame).toBe('none');
   expect(original).toEqual({type,frame:'custom',private:true});
  }
 });
});
