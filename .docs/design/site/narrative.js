(() => {
  const scenes = [...document.querySelectorAll('.scene')];
  const chapters = [
    ['Reference Overview', 'overview'],
    ['Platform Architecture', 'platform-architecture'],
    ['Agentic Harness', 'agentic-harness'],
    ['Product Discovery', 'product-management'],
    ['Product Design', 'product-design'],
    ['Software Architecture', 'architecture'],
    ['Development', 'development'],
    ['Final Product', 'platform'],
    ['Knowledge Graph', 'knowledge-graph'],
    ['Hosting Options', 'hosting']
  ];
  const get = id => document.getElementById(id);
  chapters.forEach(([name, id], i) => {
    const link = document.createElement('a');
    link.className = 'chapter';
    link.href = '#' + id;
    link.dataset.chapter = get(id).dataset.chapter;
    link.innerHTML = `<span class="chapter-num">${String(i + 1).padStart(2, '0')}</span><span class="chapter-label">${name}</span>`;
    const numbers = scenes.flatMap((scene, index) => scene.dataset.chapter === link.dataset.chapter ? [index + 1] : []);
    const range = document.createElement('span');
    range.className = 'chapter-range';
    range.textContent = numbers.length === 1 ? 'Scene ' + numbers[0] : 'Scenes ' + numbers[0] + '–' + numbers[numbers.length - 1];
    link.append(range);
    document.querySelector('.chapters').append(link);

  });
  let index = 0;
  function go(i) {
    if (scenes[i]) location.hash = scenes[i].id;
  }
  const discoveryDialogs = [...document.querySelectorAll('.ds-dialog')];
  let returnLink;
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && !link.closest('dialog') && discoveryDialogs.some(dialog => link.hash === '#' + dialog.id)) {
      returnLink = link;
    }
  });
  for (const dialog of discoveryDialogs) {
    function dismiss(event) {
      event.preventDefault();
      if (location.hash !== '#' + dialog.id) return;
      history.replaceState(null, '', location.href.split('#')[0] + '#discovery-overview');
      render();
      if (returnLink?.closest('.scene.active')) returnLink.focus();
      returnLink = null;
    }
    dialog.querySelector('.ds-dismiss').addEventListener('submit', dismiss);
    dialog.addEventListener('cancel', dismiss);
  }
  function render() {
    const requested = location.hash.slice(1).split('/')[0];
    const id = requested === 'release-acceptance' ? 'customer-runtime' : requested === 'technical-contract' ? 'technical-blueprint' : requested === 'build-evaluation' ? 'build-tasks' : requested;
    const detail = discoveryDialogs.find(dialog => dialog.id === id);
    for (const dialog of discoveryDialogs) {
      if (dialog.open && dialog !== detail) dialog.close();
    }
    index = Math.max(0, scenes.findIndex(scene => scene.id === (detail ? 'discovery-overview' : id)));
    scenes.forEach((scene, i) => {
      scene.inert = i !== index;
      scene.classList.toggle('active', i === index);
    });

    const active = scenes[index];
    active.scrollTop = 0;
    active.querySelector('h1').focus({preventScroll:true});
    document.querySelectorAll('.chapter').forEach(link => {
      const selected = link.dataset.chapter === active.dataset.chapter;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    get('prev').disabled = index === 0;
    get('next').disabled = index === scenes.length - 1;
    if (detail && !detail.open) detail.showModal();
  }
  get('prev').onclick = () => go(index - 1);
  get('next').onclick = () => go(index + 1);
  document.addEventListener('keydown', event => {
    if (event.target.closest('dialog')) return;
    if (event.target.closest("input, textarea, select, [contenteditable=true]")) return;
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.defaultPrevented) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
    if (/^[0-9]$/.test(event.key)) {
      const chapterNumber = Number(event.key) || 10;
      location.hash = chapters[chapterNumber - 1][1];
    }
  });
  window.addEventListener('hashchange', render);
  render();
})();

(() => {
  const el = name => document.getElementById('fp-'+name);
  const beats = [
    ['Return','“I found the attachment.”','The applicant opens the portal on another device. The recovery card is already waiting.'],
    ['Ask','“Where was I?”','The product’s recovery assistant finds the same draft and offers to reopen it.'],
    ['Resume','“There’s my checklist.”','The document guide restores step two with the applicant’s saved details.'],
    ['Save','“I can come back to this.”','The new revision is saved. When the applicant returns, the page and assistant will pick up from the same place.']
  ];
  const states=['Active draft','Active draft','Step 2 of 3','Saved · revision 8'];
  const copies=['Your supporting documents checklist is ready to resume.','Your supporting documents checklist is ready to resume.','Supporting documents · Your previously saved fields are restored.','Your progress is saved. The application remains a draft.'];
  const replies=['You have an active draft. Shall we open it?','I found your housing assistance draft. Shall we open the attachment checklist?','Your checklist is open. You can save your progress before leaving.','Saved. You can resume from this step on another device.'];
  let beat=0, mode='page', timer=null;
  let reminderDue=false;
  function renderAgents(){
    const roles=[
      ['Customer assistant','Responds to the customer',mode==='agent'?replies[beat]:'Available in the portal with access to the customer’s own records.'],
      ['Product care agent','Acts on domain rules',reminderDue?'Detected an active, unfinished draft approaching its seven-day expiry.':'Watches draft status, outstanding attachments and expiry time.'],
      ['Analytics agent','ClickHouse · product events',beat===3?'Deduplicates DraftSaved and updates the recovery funnel.':'Counts returns and resumes by journey step to reveal drop-off.'],
      ['Operations agent','OpenTelemetry · Grafana',beat===3?'Checks outbox delivery lag after the save; escalates sustained backlog to the on-call team.':'Monitors API latency and errors in Prometheus; opens linked Tempo traces to locate slow calls.'],
      ['Security agent','Image inventory · CVE feed','Matches new CVEs against deployed image digests and opens a remediation ticket for affected workloads.'],
      ['Communications agent','SendGrid · Twilio',reminderDue?'Applies consent, channel preference and a per-draft deduplication key before delivery.':'Awaits an eligible product event and the customer’s notification preferences.']
    ];
    el('crew').replaceChildren(...roles.map(([name,scope,activity])=>{
      const card=document.createElement('article'),image=document.createElement('img'),head=document.createElement('b'),tag=document.createElement('small'),copy=document.createElement('p');
      image.src='logos/robot-discovery.png';image.alt='';
      head.textContent=name;tag.textContent=scope;copy.textContent=activity;card.append(image,head,tag,copy);return card;
    }));
    const channel=el('channel').value;
    el('proactive').textContent=reminderDue
      ? 'The product care agent created a reminder with a link to the outstanding checklist. '+({'in-app':'It appears in the portal.','email':'The communications agent queues an email through SendGrid.','sms':'The communications agent queues a text through Twilio.'})[channel]
      : 'Advance to one day before expiry to see the agent intervene before the customer asks.';
    el('signal').textContent=reminderDue?'Reset reminder example':'Advance product clock →';
    const reminder=el('reminder');
    reminder.hidden=!reminderDue;
  }
  el('signal').onclick=()=>{pause();reminderDue=!reminderDue;renderAgents();};
  el('channel').onchange=renderAgents;
  function pause(){
    clearTimeout(timer);timer=null;
    el('play').textContent=beat===3?'↻ Replay the story':'▶ Play the story';
  }
  function show(index, surface){
    beat=index;mode=surface;
    const assisted=mode==='agent';
    const [name,quote,caption]=beats[index];
    if(index===3 || index===0)reminderDue=false;
    renderAgents();
    el('beat').textContent='0'+(index+1)+' / 04　'+name;
    el('quote').textContent=quote;el('caption').textContent=caption;
    el('state').textContent=states[index];el('copy').textContent=copies[index];
    el('turn').hidden=!assisted;
    el('agent').textContent=index===2?'Document guide':'Recovery assistant';
    el('reply').textContent=replies[index];
    el('action').textContent=['Resume application','Open my checklist','Save progress','Restart example'][index];
    el('components').textContent=(assisted?'AssistantTurn → ':'Page → ')+'RecoveryCard · Status · PrimaryAction';
    const trace=[
      [assisted?'Product agent':'Application BFF',assisted?'OpenShell · scoped tool call':'Compose the registered card'],
      ['Knowledge graph','Applicant A owns draft D-42'],
      ['Rust domain API',index===3?'PATCH · verify owner & revision':'GET · verify owner & expiry'],
      [index===3?'JetStream':'Draft store',index===3?'DuckDB commit → DraftSaved':'DuckDB · step 2, revision 7']
    ];
    el('path').replaceChildren(...trace.map(([title,detail],n)=>{
      const node=document.createElement('div'),head=document.createElement('b'),text=document.createElement('span');
      node.style.setProperty('--hop',n);head.textContent=title;text.textContent=detail;node.append(head,text);return node;
    }));
    for(const [i,b] of [...el('chapters').children].entries())b.setAttribute('aria-pressed',String(i===beat));
    document.querySelectorAll('[data-fp-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fpMode===mode)));
  }
  function playNext(){
    if(beat===3){pause();return;}
    timer=setTimeout(()=>{show(beat+1,'agent');playNext();},3800);
  }
  el('play').onclick=()=>{
    if(timer){pause();return;}
    if(beat===3)show(0,'page');
    el('play').textContent='Ⅱ Pause story';playNext();
  };
  beats.forEach(([name],i)=>{
    const b=document.createElement('button');b.textContent=name;
    b.onclick=()=>{show(i,i?'agent':'page');pause();};el('chapters').append(b);
  });
  document.querySelectorAll('[data-fp-mode]').forEach(b=>b.onclick=()=>{show(beat===0&&b.dataset.fpMode==='agent'?1:beat,b.dataset.fpMode);pause();});
  el('action').onclick=()=>{const next=beat===0?2:(beat+1)%4;show(next,next===0?'page':mode);pause();};
  window.addEventListener('hashchange',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  show(0,'page');
})();

(() => {
  const run = document.querySelector('#build-run');
  const results = document.querySelector('#build-results');
  function showEvidence() {
    const fixed = run.value === 'fixed';
    const rows = [
      ['Unit and API checks · Pass', 'An owner resumes at step two. An unrelated account cannot read the saved fields.'],
      ['Infrastructure and integration · Pass', 'The migration succeeds against the prior schema. The planned service identity can write the draft and outbox entry in one transaction.'],
      ['Review agent · Contract coverage', 'The UI and service follow the reviewed boundaries. PR-042 links its code, infrastructure plan and tests to ADR-007.'],
      [fixed ? 'Grill agent · Regression passes' : 'Grill agent · Regression fails', fixed ? 'The consumer deduplicates by event ID. Replaying DraftSaved twice produces one completion-metric input.' : 'Restart the relay after publish but before acknowledgement. Replaying DraftSaved counts one save twice.'],
      [fixed ? 'Evaluation · Ready for human review' : 'Evaluation · Return to coding agent', fixed ? 'The revised candidate includes the consumer fix and repeat-delivery regression result. A reviewer can now assess the merge.' : 'Hold the candidate. Add event-ID deduplication and rerun the replay case alongside the original contract checks.']
    ];
    results.replaceChildren(...rows.map(([title,copy]) => {
      const item = document.createElement('section');
      const heading = document.createElement('h3');
      const detail = document.createElement('p');
      heading.textContent = title;
      detail.textContent = copy;
      item.append(heading,detail);
      return item;
    }));
  }
  run.addEventListener('change',showEvidence);
  showEvidence();
})();

const recoveryWalkthrough = document.querySelector('.kw-recovery');
if (recoveryWalkthrough) {
  recoveryWalkthrough.addEventListener('click', event => {
    const button = event.target.closest('[data-recovery-step]');
    if (!button) return;
    for (const step of recoveryWalkthrough.querySelectorAll('button')) {
      step.setAttribute('aria-pressed', String(step === button));
    }
    const copy = recoveryWalkthrough.querySelector(
      `template[data-recovery-copy="${button.dataset.recoveryStep}"]`
    );
    recoveryWalkthrough.querySelector('.kw-detail').textContent = copy.content.textContent;
  });
}

const harnessComponents = document.querySelector('#harness-components');
if (harnessComponents) {
  harnessComponents.querySelector('.ah-trail').addEventListener('click', event => {
    const choice = event.target.closest('[data-build]');
    if (!choice) return;
    const selected = choice.dataset.build;
    for (const button of harnessComponents.querySelectorAll('[data-build]')) {
      button.setAttribute('aria-pressed', String(button === choice));
    }
    for (const part of harnessComponents.querySelectorAll('[data-build-part]')) {
      part.classList.toggle('ah-selected', part.dataset.buildPart === selected);
    }
    const caption = harnessComponents.querySelector(`[data-build-caption="${selected}"]`);
    harnessComponents.querySelector('.ah-caption').textContent = caption.content.textContent;
  });
}

const intelligenceView = document.querySelector('.ai-figure');
if (intelligenceView) {
  function showModelRoute(route) {
    intelligenceView.dataset.aiRoute = route;
    for (const button of intelligenceView.querySelectorAll('[data-ai-choice]')) {
      button.setAttribute('aria-pressed', String(button.dataset.aiChoice === route));
    }
    for (const node of intelligenceView.querySelectorAll('[data-ai-for]')) {
      node.classList.toggle('ai-on', node.dataset.aiFor.split(' ').includes(route));
    }
  }
  intelligenceView.querySelector('.ai-tabs').addEventListener('click', event => {
    const choice = event.target.closest('[data-ai-choice]');
    if (choice) showModelRoute(choice.dataset.aiChoice);
  });
  showModelRoute(intelligenceView.dataset.aiRoute);
}

if (harnessComponents) {
  const replay = harnessComponents.querySelector('.hc-replay');
  const choices = [...harnessComponents.querySelectorAll('[data-build]')];
  let playback;
  function stopAssembly() {
    clearInterval(playback);
    playback = undefined;
    replay.textContent = 'Replay assembly ↻';
  }
  replay.addEventListener('click', () => {
    if (playback) return stopAssembly();
    choices[0].click();
    let step = 0;
    replay.textContent = 'Pause assembly';
    playback = setInterval(() => {
      choices[++step].click();
      if (step === choices.length - 1) stopAssembly();
    }, 1800);
  });
  harnessComponents.querySelector('.ah-trail').addEventListener('click', event => {
    if (event.isTrusted) stopAssembly();
  });
  window.addEventListener('hashchange', stopAssembly);
}

const policyExample = document.querySelector('.cp-policy');
if (policyExample) {
  function renderPolicyDecision() {
    const claims = Object.fromEntries([...policyExample.querySelectorAll('select')]
      .map(control => [control.dataset.cp, control.value]));
    const result = policyExample.querySelector('output');
    let decision = 'Allow';
    let reason = 'The role grants this action and both record boundaries match.';
    if (claims.signature !== 'valid') {
      decision = 'Reject';
      reason = 'Signature verification failed. The API cannot trust the claims.';
    } else if (claims.tenant !== 'north') {
      decision = 'Deny';
      reason = 'The caller belongs to a different tenant than SKU-01.';
    } else if (claims.group !== 'east') {
      decision = 'Deny';
      reason = 'The caller is outside the record’s East operations group.';
    } else if (claims.action === 'write' && claims.role !== 'editor') {
      decision = 'Deny';
      reason = 'Adjusting stock requires the inventory editor role.';
    }
    result.dataset.decision = decision;
    result.textContent = decision + ' · ' + reason;
  }
  policyExample.addEventListener('change', renderPolicyDecision);
  renderPolicyDecision();
}
