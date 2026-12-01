(() => {
  const bench = document.querySelector('#design-bench');
  const page = document.querySelector('#proto-page');
  const label = document.querySelector('#action-copy');
  const review = document.querySelector('#design-review');
  const approve = document.querySelector('#design-approve');
  const pages = [
    ['applications', 'Your applications', 'Housing assistance', 'Your draft is saved at step two. Return to the attachment checklist when you’re ready.', 'Draft'],
    ['applications/resume', 'Continue your application', 'Step 2 · Supporting documents', 'Your saved address and household details are restored. Confirm the attachment checklist to finish this sample flow.', 'In progress'],
    ['applications/confirmation', 'Application submitted', 'Submission confirmation', 'Your completed application is ready for review.', 'Submitted']
  ];
  const agents = [...document.querySelectorAll('[data-pd-agent]')];
  const filenames = ['recovery-brief.md','recovery.tokens.json','RecoveryCard.contract','draft-fixtures.json','FLOW-03.prototype','design-addendum.md'];
  const history = productRecords.list().filter(item => item.stage === 'product-design');
  let previous = history.at(-1);
  let scoped = previous?.files.at(-1)[1].some(([key]) => key === 'Reviewed by') || false;
  let verified = null;
  let selectedAgent = 0;
  function selectAgent(index) {
    selectedAgent = index;

    agents.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===index)));
    document.querySelector('#pd-detail').textContent =
      document.querySelector(`[data-pd-copy="${index}"]`).content.textContent;
    document.querySelector('#pd-next').textContent = index === agents.length-1 ? 'Restart walkthrough ↺' : 'Follow next agent →';
    updatePackage();
  }
  agents.forEach((item,i)=>item.onclick=()=>selectAgent(i));
  document.querySelector('#pd-next').onclick=()=>{

    selectAgent((selectedAgent+1)%agents.length);
  };
  let accepted = previous?.files.at(-1)[1];
  const fixture = document.querySelector('#pd-fixture');
  const components = [
    ['Status@1','System primitive','Badge or banner for the current recovery state.'],
    ['PrimaryAction@1','System primitive','Tokenized action with the approved label.'],
    ['RecoveryCard@1','Product extension','Composes status, summary and the permitted next action.'],
    ['AssistantTurn@1','Agent pattern','Frames the recovery card with a user question and a contextual reply.']
  ];
  const registry = document.querySelector('#pd-registry');
  for (const [name,kind,description] of components) {
    const entry=document.createElement('details');
    const heading=document.createElement('summary');
    heading.textContent=name;
    const body=document.createElement('p');
    body.textContent=kind+' · '+description;
    entry.append(heading,body);registry.append(entry);
  }
  function agentSurface() {
    return document.querySelector('[name="pd-surface"]:checked').value==='agent';
  }
  function composition() {
    return (agentSurface() ? 'AssistantTurn@1 → ' : 'Application page → ')+'RecoveryCard@1 (Status@1 + PrimaryAction@1'+(scoped ? ' for active owner only)' : ')');
  }
  document.querySelectorAll('[name="pd-surface"]').forEach(control=>control.onchange=()=>{current=0;render();});
  document.querySelector('#pd-show-preview').onclick=()=>{
    page.scrollIntoView({block:'center'});page.tabIndex=-1;page.focus({preventScroll:true});
  };
  function renderSurface() {
    document.querySelector('#pd-recipe').textContent=composition() + (scoped && fixture.value !== 'active' ? ' · No action mounted for this fixture.' : '');
    registry.lastElementChild.classList.toggle('pd-unused',!agentSurface());
    if (!agentSurface()) return;
    const header=document.createElement('div');
    header.className='pd-chat';
    const question=document.createElement('q');
    question.textContent=current===0 ? 'Can I pick up where I left off?' : 'What happens next?';
    const response=document.createElement('p');
    const avatar=document.createElement('img');
    avatar.src='logos/robot-design.png';avatar.alt='Design agent';
    const reply=fixture.value==='denied' ? 'I can only show applications linked to your account.' :
      fixture.value==='expired' ? 'The recovery window has closed.' :
      current===0 ? 'Your draft is saved. You can resume at the attachment checklist.' : page.querySelector('.draft-card p').textContent;
    response.append(avatar,reply);header.append(question,response);page.prepend(header);
  }
  function fields() {
    const choice = id => document.querySelector(id).selectedOptions[0].textContent;
    return [
      ['Source', document.querySelector('#prototype-source').textContent || 'Discovery brief · example preview'],
      ['Component contract', choice('#ui-system')+' · '+choice('#ui-component')+' · '+choice('#ui-layout')+' · '+bench.querySelector('[name="action-color"]:checked').value],
      ['Journey', '/'+pages[0][0]+' → '+choice('#ui-flow')+' · Primary action: '+(label.value.trim() || 'Resume application')],
      ['Acceptance', 'REQ-001: restore the owner’s last saved step. REQ-003: explain expiry; withhold draft details from a different owner.'],
      ['Fixture coverage','Active owner · expired owner · different owner'],
      ['Experience composition',composition()], ['Entry route',pages[0][0]], ['Workflow',choice('#ui-flow')], ['Action label',label.value.trim() || 'Resume application']
    ];
  }
  function displayFields(container, rows) {
    container.replaceChildren(...rows.flatMap(([name,value])=>{
      const key=document.createElement('dt'), detail=document.createElement('dd');
      key.textContent=name; detail.textContent=value; return [key,detail];
    }));
  }
  function artifacts(rows) {
    const checked = bench.querySelector('[name="action-color"]:checked').value;
    const primary = label.value.trim() || 'Resume application';
    return [
      [['Source brief', rows[0][1]], ['REQ-001','Restore the owner’s fields and last active step.'], ['REQ-003','Show expiry after seven days; conceal another owner’s draft.']],
      [['theme',bench.dataset.system], ['action.primary',checked], ['status.presentation',bench.dataset.component]],
      [['RecoveryCard',bench.dataset.layout+' layout · '+bench.dataset.component], ['Action eligibility',scoped ? 'Active owner only' : 'Unspecified'], ['active',primary+' → step 2'], ['expired','Expiry message · no resume action'], ['denied','Generic unavailable state · no draft fields']],
      [['D-101','Owner A · active · saved step 2'], ['D-102','Owner A · expired · 8 days inactive'], ['D-103','Owner B · access denied to Owner A']],
      [['Entry', '/'+pages[0][0]], ['Screens',rows[2][1]], ['State coverage','Active, expired, denied']],
      rows
    ];
  }
  function drawArtifact(contents) {
    document.querySelector('#pd-file-count').textContent='6 agent drafts · select an artifact to inspect';
    document.querySelector('#pd-file-name').textContent=filenames[selectedAgent];
    const preview=document.querySelector('#pd-artifact-preview');
    const list=document.createElement('dl');
    displayFields(list,contents[selectedAgent]);
    preview.replaceChildren(list);
    if (selectedAgent===1) {
      const swatch=document.createElement('i');
      swatch.className='pd-token-swatch';
      swatch.style.backgroundColor=contents[1][1][1];
      list.querySelectorAll('dd')[1].prepend(swatch);
    }
    if (selectedAgent===3 || selectedAgent===4) {
      for (const [i,state] of ['active','expired','denied'].entries()) {
        const button=document.createElement('button');
        button.textContent=selectedAgent===3 ? 'Load D-10'+(i+1) : 'Try '+state+' screen';
        button.onclick=()=>{
          fixture.value=state; current=0; render();
          page.scrollIntoView({block:'center',behavior:'instant'});
          page.tabIndex=-1;page.focus({preventScroll:true});
        };
        preview.append(button);
      }
    }
    document.querySelector('#pd-portfolio').replaceChildren(...filenames.map((name,i)=>{
      const button=document.createElement('button');
      button.textContent=name;button.setAttribute('aria-pressed',String(selectedAgent===i));
      button.onclick=()=>selectAgent(i);
      return button;
    }));
  }
  function packageSnapshot(rows,contents) {
    return [...rows,...contents.slice(0,-1).map((artifact,i)=>[filenames[i],artifact.map(([key,value])=>key+' · '+value).join(' | ')])];
  }
  function updatePackage() {
    const rows=fields();
    const contents=artifacts(rows);
    drawArtifact(contents);
    displayFields(document.querySelector('#pd-fields'),rows);
    const signature = JSON.stringify(packageSnapshot(rows,contents));
    const matches = previous?.files.every(([name, data], i) => i === 5 ||
      JSON.stringify(data) === JSON.stringify(contents[i])) &&
      rows.every(([key,value]) => new Map(accepted).get(key) === value);
    approve.disabled = matches || verified !== signature || !reviewer.value.trim();
    document.querySelector('#pd-status').textContent = matches ? 'Approved · v'+previous.rev : 'Working revision';
    document.querySelector('#pd-fix').hidden = scoped;
    document.querySelector('#pd-finding').textContent = !scoped
      ? 'Finding open. The prototype hides Resume on expired and other-owner drafts. The component contract leaves action eligibility unspecified.'
      : verified === signature ? 'Review passed. The contract and both surfaces agree on all three fixtures.' : 'Owner rule recorded. Run the review agent against this working revision.';
    if (verified !== signature) document.querySelector('#pd-checks').replaceChildren();
    document.querySelector('#pd-impact').textContent = matches ? new Map(accepted).get('Revision impact') : impact(rows);
    const received=document.querySelector('#pd-received');
    if (!accepted) received.textContent='Awaiting a reviewed design addendum from Product Design.';
    else {
      received.dataset.revision='product-design/v'+previous.rev;
      const list=document.createElement('dl'); displayFields(list,accepted); received.replaceChildren(list);
    }
  }
  document.addEventListener('discovery-handoff', event => {
    const dedicated = event.detail === 'Dedicated recovery page';
    pages[0][0] = dedicated ? 'recover' : 'applications';
    pages[0][1] = dedicated ? 'Recover your saved application' : 'Your applications';
    render();
  });
  let current = 0;
  function render() {
    const withReview = document.querySelector('#ui-flow').value === 'review';
    const journey = withReview ? [...pages.slice(0, 2), ['applications/review','Review your application','Check before submitting','Review the restored details and attachment checklist before confirming submission.','Ready to submit'], pages[2]] : pages;
    const [path, title, card, description, badge] = journey[current];
    for (const key of ['system','component','layout']) bench.dataset[key] = document.querySelector('#ui-'+key).value;
    const action = label.value.trim() || 'Resume application';
    bench.querySelector('.sample-action').textContent = action;
    document.querySelector('#proto-path').textContent = '/' + path;
    page.innerHTML = `<h3>${title}</h3><div class="draft-card"><span class="draft-badge">${badge}</span><h4>${card}</h4><p>${description}</p></div>`;
    updatePackage();
    if (fixture.value !== 'active') {
      const expired = fixture.value === 'expired';
      page.innerHTML = expired
        ? '<h3>Draft expired</h3><div class="draft-card"><span class="draft-badge">Expired</span><p>After seven days of inactivity this draft can no longer be resumed.</p></div>'
        : '<h3>Application unavailable</h3><div class="draft-card"><p>This application is unavailable for this account.</p></div>';
      document.querySelector('#proto-path').textContent='/'+pages[0][0]; renderSurface(); return;
    }
    if (current < journey.length - 1) {
      const button = document.createElement('button');
      button.className = 'proto-action';
      button.textContent = current === 0 ? action : withReview && current === 1 ? 'Review details' : 'Confirm and submit';
      button.onclick = () => { current++; render(); };
      page.querySelector('.draft-card').append(button);
    }
    renderSurface();
  }
  bench.addEventListener('input', event => {
    if (event.target.id === 'ui-flow' || event.target === fixture) current = 0;
    bench.style.setProperty('--action-color', bench.querySelector('[name="action-color"]:checked').value);
    approve.disabled = false;
    review.textContent = 'Changes applied to the component library and prototype · Ready for review.';
    render();
  });
  document.querySelector('#proto-reset').onclick = () => { current = 0; render(); };
  const reviewer = document.querySelector('#pd-reviewer');
  reviewer.oninput = updatePackage;
  function impact(rows) {
    if (!previous) return 'Initial issue. Architecture reviews FLOW-03, its fixtures and the recovery contract.';
    const old = new Map(accepted);
    const changed = rows.filter(([key,value]) => old.get(key) !== value).map(([key]) => key);
    const notes = [];
    if (changed.includes('Workflow') || changed.includes('Entry route') || changed.includes('Source'))
      notes.push('Behavior changed. Architect and QA revisit FLOW-03, REQ-001, journey fixtures and the build plan.');
    if (changed.includes('Action label')) notes.push('Copy changed. Product Design reviews the action label against the approved journey.');
    if (changed.includes('Component contract') || changed.includes('Experience composition'))
      notes.push('Component contract changed. The design steward and API owner review RecoveryCard consumers and REQ-003.');
    return 'Compared with v'+previous.rev+' · '+(notes.join(' ') || 'Review the existing design basis.');
  }
  document.querySelector('#pd-fix').onclick = () => {scoped=true; selectAgent(2); render();};
  document.querySelector('#pd-check').onclick = () => {
    const surface = document.querySelector('[name="pd-surface"]:checked');
    const state = fixture.value, step = current;
    const results = [];
    current = 0;
    for (const control of document.querySelectorAll('[name="pd-surface"]')) {
      control.checked = true;
      for (const sample of ['active','expired','denied']) {
        fixture.value = sample; render();
        const action = Boolean(page.querySelector('.proto-action'));
        const content = page.textContent;
        const expected = {active:'saved at step two',expired:'Draft expired',denied:'Application unavailable'};
        const privateDetailsHidden = sample !== 'denied' || !content.includes('Housing assistance');
        const pass = scoped && action === (sample === 'active') && content.includes(expected[sample])
          && privateDetailsHidden && Boolean(page.querySelector('.pd-chat')) === (control.value === 'agent');
        results.push({pass, text:control.value+' · '+sample+' · '+(action ? 'Resume visible' : 'Resume withheld')});
      }
    }
    surface.checked=true; fixture.value=state; current=step; render();
    if (results.every(result=>result.pass)) verified=JSON.stringify(packageSnapshot(fields(),artifacts(fields())));
    updatePackage();
    document.querySelector('#pd-checks').replaceChildren(...results.map(({pass,text})=>{
      const line=document.createElement('div');line.textContent=(pass?'✓ ':'Review needed · ')+text;return line;
    }));
  };
  approve.onclick = () => {
    if (approve.disabled) return;
    const rows=fields(), docs=artifacts(rows);
    accepted=[...rows,['Reviewed by',reviewer.value.trim()],['Fixture review','Page and assistant · active, expired and different owner passed'],['Open exceptions','None'],['Revision impact',impact(rows)]];
    docs[5]=accepted;
    const edges=[
      ['FLOW-03','satisfies','REQ-001'],['FLOW-03','constrained by','REQ-003'],
      ['FLOW-03','composes','RecoveryCard@1'],['RecoveryCard@1','uses','Status@1'],
      ['RecoveryCard@1','offers only to active owner','PrimaryAction@1'],
      ['REQ-003','verified by','draft-fixtures.json']
    ];
    if (agentSurface()) edges.push(['AssistantTurn@1','presents','RecoveryCard@1']);
    productRecords.save('product-design',filenames.map((name,i)=>[name,docs[i]]),edges);
    previous=productRecords.list().filter(item=>item.stage==='product-design').at(-1);
    selectAgent(5);
    review.textContent='Approved by '+reviewer.value.trim()+' · v'+previous.rev+' delivered to Architecture.';
  };
  render();
})();
