'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../apps/master/entry.js'),'utf8');
const start = source.indexOf('    function modeFields('), end = source.indexOf('    const levelChips',start);
assert.ok(start > 0 && end > start);
class FakeFormData extends Map {
    constructor(form) {
        super(Object.entries(form.elements).filter(([,f])=>!f.disabled && (f.checked === undefined || f.checked)).map(([k,f])=>[k,f.value]));
    }
}
const escape = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const context=vm.createContext({FormData:FakeFormData,t:(lv,en)=>lv,escape,routeRemote:{kinds:{mykoob:['Mykoob','Mykoob']}}});
vm.runInContext(source.slice(start,end)+';this.sync=syncActivityPlan;this.mode=modeValues;this.markup=modeFields;',context);
const value = value => ({value});
const checkbox = checked => ({value:'1',checked});
const opt = {disabled:false}, summary = {innerHTML:''}, save = {disabled:false};
const form={dataset:{},elements:{remote:value(''),access:value('shared'),feedback:{value:'end',querySelector:()=>opt},name:value('Test'),seats:value('30'),incidents:checkbox(true),returns:checkbox(true),finalApproval:checkbox(true),confirmPlan:checkbox(false),until:value('2026-12-24'),contactKind:value('mykoob'),contactTo:value('Vadītājs'),terms:value('')},querySelector(s){return s==='[data-activity-plan]'?{querySelector:()=>summary}:s==='button[type="submit"]'?save:null;}};
const sync=()=>context.sync(form), e=form.elements;
assert.ok(context.markup(null).includes('name="confirmPlan"'));
assert.equal(context.sync(form,true),true); assert.equal(save.disabled,false); assert.equal(e.confirmPlan.disabled,true);
e.remote.value='1';assert.equal(sync(),false);assert.equal(save.disabled,true);assert.equal(opt.disabled,true);
assert.match(summary.innerHTML,/Viena kopīga saite, līdz 30/);assert.match(summary.innerHTML,/atlikušo laiku/);
e.access.value='codes';e.feedback.value='now';sync();assert.equal(opt.disabled,false);
assert.match(summary.innerHTML,/30 individuālas vienreizējas saites/);assert.match(summary.innerHTML,/Uzreiz pēc derīga iesnieguma/);
e.confirmPlan.checked=true;assert.equal(sync(),true);assert.equal(save.disabled,false);
e.seats.value='2';assert.equal(sync(),false);assert.equal(e.confirmPlan.checked,false);assert.equal(save.disabled,true);
assert.match(summary.innerHTML,/2 individuālas/);
e.confirmPlan.checked=true;sync();e.access.value='shared';sync();assert.equal(e.feedback.value,'end');assert.equal(e.confirmPlan.checked,false);
e.feedback.value='approve';sync();assert.match(summary.innerHTML,/Pēc grupas beigām un vadītāja atļaujas/);
e.terms.value='<img src=x>';sync();assert.ok(!summary.innerHTML.includes('<img'));assert.ok(summary.innerHTML.includes('&lt;img'));
e.until.value='';sync();assert.match(summary.innerHTML,/gaidīšanas statusu/);
e.incidents.checked=false;sync();assert.match(summary.innerHTML,/Servera drošības pārbaudes/);
e.confirmPlan.checked=true;assert.equal(sync(),true);e.remote.value='';assert.equal(sync(),true);assert.equal(e.confirmPlan.disabled,true);
console.log('Passed: activity plan logic, shared/individual, approval gate, input changes, safe text, in-person.');
