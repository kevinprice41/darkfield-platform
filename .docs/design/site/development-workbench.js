(() => {
  const el=id=>document.getElementById('dev-'+id);
  const specs=[
    ['Model migration','Data coding agent',[],'draft-model.md','Draft + outbox migration','Apply and roll back against seeded records.'],
    ['Recovery API','Service coding agent',[1],'recovery-api-contract.md','Rust owner and expiry checks','Different owner → unavailable; stale revision → conflict.'],
    ['Recovery experience','Experience coding agent',[2],'design-basis.md','BFF mapping and recovery UI','Replay active, expired and denied fixtures.'],
    ['Event delivery','Platform coding agent',[1],'draft-save.flow.md','Outbox relay, JetStream consumer and Terraform changes','Retry after publish; record one observation per event ID.'],
    ['Acceptance suite','Verification coding agent',[3,4],'verification-matrix.md','Cross-device regression suite and release manifest','Resume at step two and inspect the resulting event trace.']
  ];
  const examplePlan=specs.map(([name,,,file,change,test],i)=>['T'+(i+1)+' · '+name,change+'. '+test]);
  let tickets=[], selected=0, frozen=false;
  function getBasis() {
    const records=productRecords.list();
    const arch=records.filter(r=>r.stage==='software-architecture').at(-1);
    const designRef=arch?.edges.find(([from,rel])=>from==='ADR-007' && rel==='implements')?.[2];
    const design=records.find(r=>r.stage==='product-design' && 'product-design/v'+r.rev===designRef);
    return {arch,design};
  }
  function details(parent,title,rows) {
    const d=document.createElement('details'),h=document.createElement('summary');
    h.textContent=title;d.append(h);
    for(const [k,v] of rows){const p=document.createElement('p');p.textContent=k+' · '+v;d.append(p);}
    parent.append(d);
  }
  let basis, timer, release='Dev', candidate='';
  function log(message) {
    const item=document.createElement('li');
    item.textContent=message;el('log').prepend(item);
  }
  function stop() {
    clearInterval(timer);timer=null;el('run').textContent='Run agents to next gate ▶';
  }
  function highlight(index) {
    document.querySelectorAll('[data-dev-stop]').forEach((node,i)=>node.classList.toggle('working',i===index));
  }
  function promote() {
    const actions=el('release-actions');actions.replaceChildren();
    if(!tickets.every(t=>t.state==='Deployed'))return;
    if(!candidate)candidate='RC-01 / '+tickets.filter(t=>t.commit).at(-1).commit;
    if(release==='Dev')button(actions,'Promote candidate to Stage',()=>{
      release='Stage';highlight(4);el('env-stage').textContent=candidate+' · deployed';
      log('Deployment agent promoted the Dev artifact to Stage.');promote();
    });
    if(release==='Stage')button(actions,'Run staging acceptance suite',()=>{
      release='Sign-off';el('env-stage').textContent=candidate+' · UAT passed';
      log('UAT agent verified cross-device resume, expiry and owner isolation. Release owner sign-off requested.');stop();promote();
    });
    if(release==='Sign-off')button(actions,'Release owner: approve production rollout',()=>{
      release='Prod';highlight(5);el('env-prod').textContent=candidate+' · rollout and smoke test passed';
      log('Release agent deployed the approved Stage artifact and verified the customer route.');stop();el('run').disabled=true;promote();
    });
  }
  function loadBasis(){
    if(frozen)return;
    basis=getBasis();
    const {arch,design}=basis;
    el('basis').textContent=arch?'Planning from architecture v'+arch.rev+' · '+(design?'approved design v'+design.rev:'example design basis'):'Example FLOW-03 / ADR-007 · issue an architecture package to plan from its actual documents.';
    const files=el('input-files');files.replaceChildren();
    if(arch){for(const pkg of [design,arch].filter(Boolean))for(const [name,rows] of pkg.files)details(files,pkg.stage+'/v'+pkg.rev+'/'+name,rows);}
    else details(files,'Example implementation plan',examplePlan);
    const edges=[...(design?.edges||[]),...(arch?.edges||[['FLOW-03','satisfies','REQ-001'],['ADR-007','constrains','Recovery API']])];
    el('input-edges').replaceChildren(...edges.map(edge=>{const p=document.createElement('p');p.textContent=edge.join(' → ');return p;}));
  }
  function blockers(t){return t.deps.filter(id=>tickets[id-1].state!=='Deployed');}
  function button(parent,text,fn){
    const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;parent.append(b);return b;
  }
  function render(){
    promote();
    const board=el('tickets');board.replaceChildren();
    tickets.forEach((t,i)=>{
      const b=button(board,t.id+' · '+t.name,()=>{selected=i;render();});
      b.setAttribute('aria-pressed',String(i===selected));
      const meta=document.createElement('small');meta.textContent=t.agent+' · '+(blockers(t).length?'Blocked':t.state);b.append(meta);
    });
    const t=tickets[selected], wait=blockers(t);
    el('title').textContent=t.id+' · '+t.name;
    const body=el('ticket-body');body.replaceChildren();
    const rows=[['Assigned to',t.agent],['Depends on',t.deps.map(id=>'DEV-'+id).join(', ')||'Ready immediately'],['Unblocks',tickets.filter(x=>x.deps.includes(selected+1)).map(x=>x.id).join(', ')||'Acceptance handoff'],['Design source',t.file],['Planned change',t.plan],['Acceptance evidence',t.test]];
    if(t.pr)rows.push(['Pull request',t.pr+' · '+t.id+' → '+t.file],['Review trail',t.log.join(' → ')]);
    if(t.commit)rows.push(['Non-production deployment','Commit '+t.commit+' · deploy exact merged revision → health and smoke checks passed.']);
    const dl=document.createElement('dl');
    for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);}
    body.append(dl);
    const actions=el('actions');actions.replaceChildren();
    const act=(label,state,note,effect)=>button(actions,label,()=>{frozen=true;effect?.();t.state=state;t.log.push(note);
      const actor=state==='Implementing' && !t.pr?t.agent:state==='Review'?t.agent:state==='Deployed'?'Deployment agent':note.startsWith('Owner')?'Product owner':'Review agent';
      log(actor+' · '+t.id+' · '+note+(state==='Deployed'?' · '+t.commit:''));
      highlight(({Implementing:1,Review:2,'Human review':2,Approved:2,Deployed:3})[state]);
      if(state==='Deployed')el('env-dev').textContent=t.commit+' · smoke test passed';
      if(state==='Human review')stop();
      render();});
    if(wait.length){actions.textContent='Waiting for '+wait.map(id=>'DEV-'+id).join(', ');return;}
    switch(t.state){
      case 'Ready':act('Assign coding agent','Implementing','Branch created');break;
      case 'Implementing':act('Apply change, run CI & open PR','Review','CI passed on patch '+(t.patch+1),()=>{t.patch++;t.pr='PR-'+(42+selected);});break;
      case 'Review':
        act('Review agent approves','Approved','Automated review approved');
        act('Request human review','Human review','Review agent escalated to owner');
        act('Request changes','Implementing','Reviewer requested a revision');break;
      case 'Human review':
        act('Human approves patch','Approved','Owner approved current patch');
        act('Return for changes','Implementing','Owner requested a revision');break;
      case 'Approved':act('Merge PR · trigger non-prod deployment','Deployed','Merged and deployed',()=>{t.commit='demo-'+t.id.toLowerCase()+'-r'+t.patch;});break;
      case 'Deployed':actions.textContent=tickets.every(x=>x.state==='Deployed')?'All tickets deployed to non-production · candidate ready for acceptance testing.':'Merged commit verified in non-production.';break;
    }
  }
  function plan(){
    if(frozen)return;
    loadBasis();
    const plan=basis.arch?.files.find(([name])=>name==='implementation-plan.md')?.[1]||examplePlan;
    tickets=specs.map(([name,agent,deps,file,change,test],i)=>({id:'DEV-'+(i+1),name,agent,deps,file,test,plan:plan.find(([k])=>k.startsWith('T'+(i+1)+' '))?.[1]||change,state:'Ready',patch:0,log:[]}));
    el('log').replaceChildren();log('Planning agent traced FLOW-03 to ADR-007 and created five linked tickets. DEV-1 is ready.');highlight(0);render();
  };
  document.addEventListener('product-records-saved',plan);
  function advance(){
    const next=tickets.findIndex(t=>t.state!=='Deployed' && !blockers(t).length);
    if(next<0){
      if(release==='Sign-off'||release==='Prod')return stop();
      el('release-actions').querySelector('button')?.click();return;
    }
    selected=next;render();
    const t=tickets[next];
    if(t.state==='Human review')return stop();
    const actions=el('actions').querySelectorAll('button');
    if(t.state==='Review' && next===1 && !t.log.includes('Review agent escalated to owner')){
      actions[1].click();return;
    }
    actions[0]?.click();
  }
  el('run').onclick=()=>{
    if(timer)return stop();
    if(tickets.some(t=>t.state==='Human review')){
      selected=tickets.findIndex(t=>t.state==='Human review');render();el('actions').querySelector('button')?.focus();return;
    }
    if(release==='Sign-off'){el('release-actions').querySelector('button')?.focus();return;}
    timer=setInterval(advance,850);el('run').textContent='Pause walkthrough';advance();
  };
  window.addEventListener('hashchange',stop);
  plan();
})();
