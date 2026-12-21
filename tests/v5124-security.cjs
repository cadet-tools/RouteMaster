'use strict';
// Synthetic local fixtures; no live task, session, or participant data.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const {webcrypto, createHash} = require('node:crypto'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const slice = (s,a,b) => s.slice(s.indexOf(a), s.indexOf(b,s.indexOf(a)));
async function check() {
    const source = read('apps/tools/workspace.js');
    const code = slice(source,'async function remotePacketTrust(', '// RouteCheck review inside the family layout:');
    const packet = {id:'fixture-attempt',task:'fixture-task',pid:'ABCDE',name:'Fixture',a:[['fixture']]};
    const sub = {id:packet.id};
    const grade = {ah:createHash('sha256').update(JSON.stringify(packet.a)).digest('hex'),pid:packet.pid,att:packet.id,task:packet.task,pct:100};
    let imports=0, saves=0, type='submission';
    const ctx = vm.createContext({packet,sub,grade,appReady:Promise.resolve(),routeSuite:{suffix:()=> 'ctx',read:key=>key.startsWith('assignment')?{publication:packet.task,reviewRevision:1}:{reviewRevision:1,results:[{id:sub.id}]},isRegistered:()=>true},
        window:{parent:{}},toolContext:{},toolContextInvalid:false,standalone:false,previewMode:false,presentWin:false,storageError:false,
        workspace:{activeId:'card'},publicTask:{id:packet.task,rm:1},activeRecord:()=>({routeReviewRevision:1,routeContext:{}}),localStorage:{getItem:()=>''},lastSaved:'',WS_KEY:'',
        incidents:[],permissions:[],importSubmission:async()=>{imports++;return {kind:type,taskId:'card',submissionId:sub.id};},toolCards:false,subs:[sub],
        findPacketTask:async()=>({id:'card',o:ctx.packet}),refs:[{}],validSubmissionShape:p=>Array.isArray(p.a),receiptRevision:x=>Number(x)||0,
        saveWorkspace(){saves++;},toolSendResults(){if(type==='submission')assert.equal(sub.remoteTrust?.state,'verified');},crypto:webcrypto,TextEncoder});
    vm.runInContext(code,ctx);
    async function run(p,g,remote=true) {ctx.packet=p;ctx.remote=remote?{sha:'fixtureSHA',...(g?{grade:g}:{})}:false;return vm.runInContext('receiveFromMaster("fixture","card","fixture-task",1,false,remote)',ctx);}
    for (const [p,g,reason] of [
        [packet,null,'servera sesija'],[{...packet,pid:undefined},grade,'ID'],
        [packet,{...grade,pid:''},'ID'],[packet,{...grade,ah:''},'atbildes'],
        [packet,{...grade,ah:'f'.repeat(64)},'atbildes'],[packet,{...grade,att:''},'mēģinājums'],
        [packet,{...grade,task:''},'uzdevums'],[{...packet,task:'other'},grade,'uzdevums'],
        [{...packet,a:[['changed']]},grade,'atbildes']
    ]) {const r=await run(p,g);assert.equal(r.kind,'quarantine');assert.ok(r.trust.reasons.includes(reason));}
    assert.equal((await run(packet,null,false)).kind,'quarantine','remote manual QR without receipt');
    // V5.12.7: an identical copy of a work already saved here (e.g. its short code typed after the server delivery) is a
    // duplicate; any other answers or a missing saved copy still go to quarantine before the importer.
    ctx.fields=[['k']]; sub.answers=[{k:'fixture'}]; type='dup';
    assert.equal((await run(packet,null,false)).kind,'dup','identical copy of saved work');
    assert.equal(imports,1); imports=0;
    assert.equal((await run({...packet,a:[['changed']]},null,false)).kind,'quarantine','changed copy without receipt');
    assert.equal((await run({...packet,id:'other-attempt'},null,false)).kind,'quarantine','unknown work without receipt');
    delete sub.answers; delete ctx.fields; type='submission';
    assert.equal(imports,0,'no invalid work reaches importer');
    assert.equal(saves,0);
    assert.equal((await run(packet,grade)).kind,'submission');
    assert.equal(sub.remoteTrust.state,'verified');assert.equal(sub.pid,'ABCDE');assert.equal(imports,1);
    assert.equal((await run({...packet,a:[['other']]},grade)).kind,'quarantine');
    assert.equal(imports,1,'verified work is not overwritten');
    assert.equal((await run({...packet,kind:'incident'},grade)).kind,'quarantine');
    type='dup';assert.equal((await run(packet,grade)).duplicate,true);
    ctx.publicTask.rm=0; type='submission';assert.equal((await run(packet,null,false)).kind,'submission','in-person unchanged');
    // Actual Master status helper: old/unchecked remote results cannot use ordinary approval.
    const master=read('apps/master/entry.js'), m=vm.createContext({t:x=>x,data:{final:{}}});
    vm.runInContext(slice(master,'    function workUntrusted(','    function model()')+slice(master,'    function workStatus(','    function resultWorks('),m);
    m.work={row:{activity:{remote:true,finalApproval:false},suffix:'fixture'},detail:{}};
    assert.equal(vm.runInContext('workStatus(work).id',m),'security');
    m.work.detail.trust={state:'verified'};assert.equal(vm.runInContext('workStatus(work).id',m),'received');
    // Store-level notification tests: category, selective removal, dismiss/repeat, no stale timer.
    const nSource=read('apps/family/family.js');
    const nCode=slice(nSource,'const routeNotices = (() => {','// V5.9.6 short code:');
    const storage=new Map(), nctx=vm.createContext({location:{pathname:'/'},document:{hidden:true,documentElement:{dataset:{familyRoot:'./'},lang:'lv'},querySelectorAll:()=>[]},
        window:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},Date,Math});
    vm.runInContext(nCode,nctx);
    const notices=vm.runInContext('routeNotices',nctx);
    notices.add({kind:'incident',id:'srv:a',title:'Incident 1',group:'A'});
    notices.add({kind:'remote',id:'start:a',title:'Sāka darbu: A',group:'A'});
    notices.add({kind:'remote',id:'work:b',title:'New work',group:'B',category:'submission'});
    assert.equal(notices.category(notices.read().items.find(x=>x.id==='srv:a')),'security');
    assert.equal(notices.category(notices.read().items.find(x=>x.id==='start:a')),'start');
    notices.dismiss(x=>x.group==='A' && notices.category(x)==='start');
    assert.equal(notices.read().items.length,2);
    notices.add({kind:'remote',id:'start:a',title:'Sāka darbu: A',group:'A'});
    assert.equal(notices.read().items.length,2,'dismissed identical notice does not return');
    notices.add({kind:'remote',id:'start:a',title:'Sāka darbu: A 2',group:'A'});
    assert.equal(notices.read().items.length,3,'changed event returns');
    notices.dismiss(()=>true);assert.equal(notices.read().items.length,0);
    assert.ok(!nCode.includes('setTimeout(() => write(v)'),'no stale delayed save');
    // V5.12.5: chronology, persistent review record independent of notification deletion, legacy migration.
    const caseId='quarantine:fixture-box:case';
    notices.recordCase({id:caseId,title:'Case',detail:'Mismatch',type:'quarantine',at:10});
    notices.add({kind:'incident',id:caseId,title:'Case',detail:'Mismatch',href:'#inbox/'+encodeURIComponent(caseId),at:10});
    notices.add({id:'later',title:'Later',at:30});
    notices.add({id:'middle',title:'Middle',at:20});
    assert.deepEqual(Array.from(notices.read().items,x=>x.id),['later','middle',caseId]);
    notices.dismiss(()=>true);
    assert.equal(notices.cases().find(x=>x.id===caseId).detail,'Mismatch');
    assert.equal(notices.archiveCase(caseId),true);
    notices.recordCase({id:caseId,title:'Case',detail:'Mismatch',type:'quarantine',at:10});
    assert.equal(notices.cases().find(x=>x.id===caseId).archived,true,'identical server retry does not unarchive');
    notices.recordCase({id:caseId,title:'Case',detail:'New mismatch',type:'quarantine',at:40});
    assert.equal(notices.cases().find(x=>x.id===caseId).archived,false,'changed evidence reopens case');
    notices.add({id:'srv:old',title:'Legacy',detail:'Old security event',href:'#incidents'});
    assert.equal(notices.read().items.find(x=>x.id==='srv:old').href,'#inbox/srv%3Aold');
    assert.ok(notices.cases().some(x=>x.id==='srv:old'));
    // V5.12.7: a deep link shows the whole «Iesniegumi» page; the selected record carries its focus key and opens its details.
    const inboxCtx=vm.createContext({routeNotices:notices,location:{hash:'#inbox/'+encodeURIComponent(caseId)},t:x=>x,en:false,escape:String,section:(title,body)=>title+body,actions:(href,title)=>'<a href="'+href+'">'+title+'</a>',
        masterIntake:{snapshot:()=>null},inboxResults:()=>'',filterBar:()=>'',list:items=>items.map(i=>i.html).join('')});
    vm.runInContext(slice(master,'    function inboxCases()','    function inboxResults()'),inboxCtx);
    const caseView=vm.runInContext('inboxCases()',inboxCtx);
    assert.ok(caseView.includes('New mismatch') && caseView.includes('data-focus="case:'+caseId+'"') && caseView.includes('Old security event'),'deep link keeps the full page and marks the selected record');
    assert.match(caseView,new RegExp('data-focus="case:'+caseId.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'"[\\s\\S]*?<details class="case-more" open>'),'selected record details open');
    // Exercise the real Master inbox round at its handler boundary; quarantine remains unacknowledged.
    const ms=read('intake.js'), noticesOut=[], acks=[], box={id:'fixture-box'};
    const items=[{id:'quarantine',box,text:'submit=fixture-quarantine',at:1},{id:'valid',box,text:'submit=fixture-valid',at:1,grade:{pid:'ABCDE'}}];
    items.incidents=[];
    const el=()=>({dataset:{},children:[],classList:{toggle(){},remove(){}},append(){},prepend(){},remove(){}});
    const ic=vm.createContext({crypto:webcrypto,TextEncoder,TextDecoder,atob,URL,Date,console,
        document:{documentElement:{lang:'lv'},createElement:el,getElementById:()=>null,querySelector:()=>null,addEventListener(){}},
        window:{dispatchEvent(){}},Event:class {},navigator:{onLine:true},addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},
        routeDev:{log(){}},routeSuite:{read:()=>({activities:[]})},routeInbox:{live:()=>[box],take:async()=>items,ack:async(b,ids)=>acks.push(...ids)},
        routeNotices:{add:n=>noticesOut.push(n),remove(){}}});
    const fixture=ms.replace('const match = await handler.match(token);','const match = {target:"RouteCheck",title:"Fixture",group:"Audit",activity:"Test"};')
        .replace('await handler.accept(match,token,screen);','(token === "fixture-quarantine" ? {kind:"quarantine",name:"Fixture",trust:{state:"unverified",reasons:["servera sesija"]}} : {kind:"submission",name:"Valid",pct:100});');
    assert.notEqual(fixture,ms);
    vm.runInContext(fixture,ic); await vm.runInContext('masterIntake.remote()',ic);
    assert.ok(noticesOut.some(n=>n.id==='quarantine:fixture-box:quarantine' && n.category==='security' && n.href==='#inbox/quarantine%3Afixture-box%3Aquarantine'));
    assert.ok(acks.includes('valid'));assert.ok(!acks.includes('quarantine'));
    assert.ok(!noticesOut.some(n=>n.category==='submission' && n.title.includes('Fixture')));
    assert.ok(read('apps/master/intake.js').includes("got?.result?.kind === 'quarantine'"));
    assert.ok(read('apps/master/intake.js').includes("['submission','new','update','work']"));
    console.log('Passed: V5.12.4 packet integrity, quarantine before import, genuine/duplicate/legacy handling, final-approval gate and notification grouping/deletion.');
}
check().catch(e=>{console.error(e);process.exitCode=1;});
