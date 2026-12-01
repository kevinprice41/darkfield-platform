(() => {
  const el = id => document.getElementById(id);
  const basis = () => {
    const rows = [...el('pd-received').querySelectorAll('dt')];
    return Object.fromEntries(rows.map(row => [row.textContent,row.nextElementSibling.textContent]));
  };
  const agents = [
    ['Design translator','Trace the brief','design-basis.md','Map the reviewed experience to implementation obligations.', design => [
      ['Design revision',el('pd-received').dataset.revision || 'Example FLOW-03'],
      ['Source',design.Source || 'Example FLOW-03 · awaiting Product Design approval'],
      ['Experience',design['Experience composition'] || 'Example application page → RecoveryCard'],
      ['Journey',design.Journey || 'Application list → resume at last saved step → submit'],
      ['Revision impact',design['Revision impact'] || 'Awaiting reviewed revision comparison'],
      ['Reviewed by',design['Reviewed by'] || 'Example design basis'],
      ['UI contract',design['Component contract'] || 'Example status badge, recovery card and primary action'],
      ['Constraints',design.Acceptance || 'REQ-001 · resume across devices. REQ-003 · owner access and seven-day expiry.']
    ]],
    ['Model architect','Reconcile the ontology','draft-model.md','Compare the existing model with the new behavior before defining storage.', () => [
      ['Reuse','Applicant, Application and their existing stable IDs.'],
      ['Propose','ApplicationDraft {id, tenant_id, owner_id, saved_step, status, last_activity, revision}. Submit OWNS_DRAFT to the ontology steward.'],
      ['Migration','Add the draft table and unique (draft_id, revision) outbox key. Existing submitted applications retain their identities.'],
      ['Trace','SRC-01 → REQ-001 → FLOW-03 → ADR-007. Record schema approval separately from implementation approval.']
    ]],
    ['Contract architect','Define the API','recovery-api-contract.md','Turn the component states into BFF and domain API contracts.', design => [
      ['Consumer',design['Experience composition'] || 'Example RecoveryCard on the application list'],
      ['Read','GET /drafts/{id} → savedStep, revision, status. The BFF maps these to the reviewed component state.'],
      ['Write','PATCH /drafts/{id} accepts saved fields and expected revision. The Rust service resolves owner and tenant from verified claims.'],
      ['Outcomes','200 active; 410 expired for the verified owner; 404 unavailable for absent or unauthorized records; 409 for stale writes.']
    ]],
    ['Runtime architect','Trace commits and events','draft-save.flow.md','Specify the synchronous and asynchronous paths and their failure boundaries.', () => [
      ['Request','Page or assistant → BFF → Rust intake service → verify tenant, owner, expiry and expected revision.'],
      ['Commit','One DuckDB writer updates the draft and inserts DraftSaved into the outbox in one transaction.'],
      ['Dispatch','Relay → NATS JetStream → analytics consumer. Include event ID, draft ID, revision and timestamp; omit saved form values.'],
      ['Recovery','Retry pending outbox entries after restart. Deduplicate by event ID before updating ClickHouse. Propagate trace context to the consumer.']
    ]],
    ['Architecture grill','Challenge failure cases','verification-matrix.md','Translate each design risk into an observable pass condition.', () => [
      ['Access isolation','Request the same ID as another owner and tenant → generic unavailable response with no saved fields.'],
      ['Expiry race','List a live draft, advance past seven days, then reopen → expired state with no resume action.'],
      ['Concurrent changes','Save revision 4 from two devices → one revision 5; the stale request gets 409.'],
      ['Relay restart','Interrupt after publish but before acknowledgment → retry is safe; only one analytical observation is recorded.']
    ]],
    ['Build planner','Sequence the patch','implementation-plan.md','Package the proposed changes in dependency order with explicit completion checks.', () => [
      ['T1 · Model','Approve schema delta. Add draft/outbox migration and verify rollback against a seeded store.'],
      ['T2 · Domain API · after T1','Implement Rust owner/expiry checks and transactional save. Run isolation, expiry and concurrency tests.'],
      ['T3 · Experience · after T2','Implement BFF response mapping and bind the approved composition. Replay active, expired and denied fixtures.'],
      ['T4 · Events · after T1','Add relay, JetStream consumer, service identity and Terraform configuration. Verify retry and deduplication.'],
      ['T5 · Acceptance · after T3 + T4','Run the reviewed cross-device journey and fault scenarios in staging. Attach results to FLOW-03 before promotion.']
    ]]
  ];
  let active=0, produced=1, issued=null;
  function select(index) {
    active=index;produced=Math.max(produced,index+1);render();
  }
  function documentRows(container,rows) {
    container.replaceChildren(...rows.flatMap(([name,value])=>{
      const term=document.createElement('dt'), detail=document.createElement('dd');
      term.textContent=name;detail.textContent=value;return [term,detail];
    }));
  }
  agents.forEach(([name,skill],index)=>{
    const button=document.createElement('button');button.type='button';
    const image=document.createElement('img');image.src='logos/robot-architecture.png';image.alt='';
    const title=document.createElement('b'), subtitle=document.createElement('small');
    title.textContent=name;subtitle.textContent=skill;button.append(image,title,subtitle);
    button.onclick=()=>select(index);el('sa-agents').append(button);
  });
  function render() {
    const design=basis(), docs=agents.map(a=>a[4](design));
    const [, ,file,purpose]=agents[active];
    [...el('sa-agents').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
    el('sa-file').textContent=file;el('sa-purpose').textContent=purpose;
    el('sa-count').textContent=produced+' of 6 technical design artifacts';
    el('sa-trace').textContent=['FLOW-03 → REQ-001 / REQ-003 → ADR-007','Applicant → owns → ApplicationDraft','RecoveryCard → BFF → intake API','Request → commit → outbox → event → consumer','Failure case → expected behavior → test evidence','T1 → T2 → T3　 /　 T1 → T4　 /　 T3 + T4 → T5'][active];
    documentRows(el('sa-content'),docs[active]);
    el('sa-files').replaceChildren(...agents.slice(0,produced).map((a,i)=>{
      const button=document.createElement('button');button.textContent=a[2];
      button.setAttribute('aria-pressed',String(active===i));button.onclick=()=>select(i);return button;
    }));
    el('sa-next').textContent=active===5?'Restart walkthrough ↺':'Follow next agent →';
    const same=JSON.stringify(docs)===issued;
    el('sa-issue').disabled=produced<6 || same;
    el('sa-status').textContent=same?'Issued to Development · session snapshot':produced<6?'Working design · assemble all six artifacts':'Package ready for review and issue';
  }
  el('sa-next').onclick=()=>{if(active===5)produced=1;select((active+1)%agents.length);};
  el('sa-issue').onclick=()=>{
    const design=basis(), docs=agents.map(a=>a[4](design));issued=JSON.stringify(docs);
    productRecords.save('software-architecture',agents.map((agent,i)=>[agent[2],docs[i]]),[
      ['ADR-007','implements',el('pd-received').dataset.revision || 'FLOW-03 (example)'],
      ['ADR-007','constrains','recovery-api-contract.md'],
      ['draft-save.flow.md','emits','DraftSaved'],
      ['T2 · Domain API','implements','recovery-api-contract.md'],
      ['T5 · Acceptance','verifies','REQ-001 / REQ-003']
    ]);
    el('sa-received').replaceChildren(...docs.map((rows,i)=>{
      const detail=document.createElement('details'), title=document.createElement('summary'), list=document.createElement('dl');
      title.textContent=agents[i][2];documentRows(list,rows);detail.append(title,list);return detail;
    }));render();
  };
  new MutationObserver(render).observe(el('pd-received'),{childList:true,subtree:true});
  render();
})();
