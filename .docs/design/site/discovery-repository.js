(() => {
  const el = id => document.getElementById(id);
  const library = [
    ['DOC-01 · Intake spec v1', 'Reuse', 'The signed-in application list already supports submission confirmation. Reuse its identity boundary and distinguish a draft from a submitted application.'],
    ['DOC-02 · Workshop notes v1', 'Superseded assumption', 'The workshop suggested keeping a draft for thirty days. The notes record a suggestion from discovery, never an approved retention rule.'],
    ['SRC-03 · Retention policy v2', 'Governing policy', 'Only the owner may reopen a draft. Expire it after seven days of inactivity. This approved policy supersedes the workshop suggestion.'],
    ['SRC-01 · Applicant interview', 'User evidence', 'The applicant left to find an attachment and returned on a phone to a blank form. Recover the draft at the last saved step.'],
    ['SRC-02 · Support tickets', 'User evidence', 'Applicants confuse a saved draft with a submission. Show a distinct state and an explicit confirmation.']
  ];
  library.push(
    ['JRN-01 · Interrupted intake journey','Journey map','Leave to find an attachment → return on another device → resume the last saved step.'],
    ['PER-01 · Returning applicant','Persona','The signed-in applicant may switch devices and needs to recognize their own active draft.']
  );
  const traces = [
    ['Interview notes','SRC-01','Interrupted intake','I left to find an attachment. Why did I have to start again?','Research + analysis agents','The interview and support tickets point to lost progress. Can we measure whether returning applicants finish intake?',0,'Problem','Progress disappears after an interruption.','Success measure','Completion rate among returning applicants.','SRC-01','supports','Opportunity brief','informs','REQ-001'],
    ['Prior requirements','DOC-01','Return to a saved draft','Can returning applicants start from the application list they already use?','Product context agent','The existing design already identifies the owner. We can reuse that boundary and specify what the API must restore.',3,'Behavior','Restore saved fields and the last active step.','Acceptance','Given an active draft, its signed-in owner resumes at the saved step.','DOC-01','informs','REQ-001','shapes','FLOW-03'],
    ['Retention policy','SRC-03','Resolve conflicting guidance','The workshop suggested thirty days. How long can we keep the draft?','Product context + requirements agents','The approved policy says seven days of inactivity. I’ll carry that limit into the requirement and the expired state.',3,'Constraint','Only the owner can reopen a draft, within seven days of activity.','Acceptance','Explain expiry and deny access to a different applicant.','SRC-03','constrains','REQ-003','governs','Expired state'],
    ['User journey','JRN-01','Choose a recovery path','What happens when someone leaves on a laptop and returns on a phone?','Ideation agent','We can compare a direct resume link with recovery from the application list. Which entry point should Design prototype?',4,'Journey','Open the chosen entry point → restore draft → confirm submission.','Design test','Switch devices and distinguish active, expired and submitted states.','JRN-01','informs','FLOW-03','satisfies','REQ-001'],
    ['Persona','PER-01','Identify the returning owner','How will a returning applicant know which draft is theirs?','Requirements + handoff agents','Ownership connects the persona to the draft. I’ll propose that relationship for the ontology steward and give Design an owner-only test.',5,'Proposed type','ApplicationDraft: owner, status, last activity and saved step.','Steward review','Applicant OWNS_DRAFT ApplicationDraft. Schema change requires approval.','PER-01','motivates','Ontology proposal','proposes','OWNS_DRAFT']
  ];
  let activeTrace = 0;
  const titles = ['Opportunity brief','Evidence register','Owner decision log','Product requirements','Design brief','Ontology proposal'];
  const storageKey = 'red-rover-intake-discovery-v1';
  let state = { draft:{choice:'Application list',reason:'',feedback:[],web:null}, versions:[] };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.draft && Array.isArray(saved.versions)) state = saved;
  } catch {}
  let selectedFile = 0;
  let revision = 'draft';
  let persistent = true;
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(state)); } catch { persistent = false; }
  }
  function search() {
    const query = el('prior-query').value.trim().toLowerCase();
    const hits = library.filter(row => row.join(' ').toLowerCase().includes(query));
    const results = hits.map(([title,status,passage]) => {
      const item = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = title + ' · ' + status;
      const text = document.createElement('p');
      text.textContent = passage;
      item.append(summary,text);
      return item;
    });
    el('prior-hits').replaceChildren(...results);
    if (!hits.length) el('prior-hits').textContent = 'No matching passage. Try “draft” or “owner”.';
  }
  function documents(record) {
    return [
      ['Problem · Applicants lose work after an interruption.', 'Outcome · Increase the share of returning applicants who complete intake. Establish the baseline first.', ...record.feedback.map(f => 'Design research question · '+f)],
      [...library.map(([id,status,passage]) => id+' / '+status+' — '+passage), record.web ? 'WEB-01 · '+record.web.excerpt+' '+record.web.url : 'WEB-01 · Run web research to attach a retrieved W3C passage and revision.'],
      ['Entry point · '+record.choice,'Owner rationale · '+(record.reason || 'Awaiting product owner decision.'),'Constraint · SRC-03 governs access and expiry.'],
      ['REQ-001 · From '+record.choice.toLowerCase()+', restore the signed-in owner’s saved fields and last step. Sources: SRC-01 and DOC-01.','REQ-002 · Clearly distinguish saved from submitted. Source: SRC-02.','REQ-003 · Deny access to another applicant and explain seven-day expiry. Source: SRC-03.',...record.feedback.map(f=>'Review finding · '+f)],
      ['FLOW-03 · '+record.choice+' → open active draft → restore step two → submission confirmation.','Design rationale · '+(record.reason || 'Awaiting owner review.'),'Validation · Switch devices and complete the task. Check the expired and unauthorized states separately.',...record.feedback.map(f=>'Validate during design review · '+f)],
      ['Existing model · Applicant and submitted Application.', 'Proposed extension · ApplicationDraft with owner, last activity, status and saved step.', 'Relationships · Applicant OWNS_DRAFT ApplicationDraft. Submission links the draft to its Application.', 'Governance · Forward the proposal to the ontology steward. Publishing requirements records evidence for this proposal; schema approval is a separate decision.']
    ];
  }
  function drawWorkbench() {
    const [kind, id, focus, owner, agent, reply, doc, field, value, check, criterion, ...path] = traces[activeTrace];
    for (const [i, button] of [...el('dw-files').children].entries()) {
      button.setAttribute('aria-pressed', String(i === activeTrace));
    }
    for (const [key, text] of Object.entries({focus, owner, agent, reply, title:titles[doc]})) el('dw-'+key).textContent=text;
    const fields = [[field,value],[check,criterion],['Source citation',id+' · '+kind]];
    el('dw-fields').replaceChildren(...fields.flatMap(([k,v])=>{
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=k; dd.textContent=v; return [dt,dd];
    }));
    const published=JSON.stringify(state.versions.at(-1))===JSON.stringify(state.draft);
    el('dw-version').textContent=published ? 'Published package · v'+state.versions.length : 'Working draft · proposed links';
    const edges=published && state.graphRevisions?.[state.versions.length]?.[id];
    const graphPath=edges ? [edges[0].from,edges[0].relation,edges[0].to,edges[1].relation,edges[1].to] : path;
    el('dw-chain').replaceChildren(...graphPath.map((text,i)=>{
      const item=document.createElement(i%2 ? 'span' : 'b');
      item.textContent=text; return item;
    }));
    if (published && doc===4) el('dw-fields').querySelector('dd').textContent=state.draft.choice+' → restore draft → confirm submission.';
  }
  for (const [i, [kind,id]] of traces.entries()) {
    const button=document.createElement('button');
    const code=document.createElement('small');code.textContent=id;
    button.append(code,kind);button.onclick=()=>{ activeTrace=i;drawWorkbench(); };
    el('dw-files').append(button);
  }
  const agents = [...document.querySelectorAll('[data-da-step]')];
  function inspectAgent(index) {
    el('da-graph-output').hidden = index !== agents.length-1;
    agents.forEach((agent,i)=>agent.setAttribute('aria-pressed',String(i===index)));
    const description=document.querySelector(`[data-da-description="${index}"]`).content;
    el('da-transfer').textContent=description.querySelector('strong').textContent;
    el('da-action').textContent=description.querySelector('span').textContent;
    el('da-next').textContent=index===agents.length-1 ? 'Restart walkthrough ↺' : 'Follow next agent →';
    activeTrace=Number(agents[index].dataset.daSource);
    drawWorkbench();
  }
  agents.forEach((agent,i)=>agent.addEventListener('click',()=>inspectAgent(i)));
  el('da-next').onclick=()=>inspectAgent((agents.findIndex(agent=>agent.getAttribute('aria-pressed')==='true')+1)%agents.length);
  el('dw-title').parentElement.querySelector('a').addEventListener('click',()=>{
    selectedFile=traces[activeTrace][6];render();
  });
  function render() {
    drawWorkbench();
    const finding = state.draft.feedback.at(-1);
    el('pending-finding').hidden = !finding;
    el('pending-finding').textContent = finding ? 'Design reviewer asks · '+finding : '';
    const version = revision === 'draft' ? null : state.versions[Number(revision)-1];
    const record = version || state.draft;
    el('repo-revision').replaceChildren(new Option('Working draft','draft'),...state.versions.map((_,i)=>new Option('Published v'+(i+1),String(i+1))));
    el('repo-revision').value = revision;
    el('repo-files').replaceChildren(...titles.map((title,i)=>{
      const button = document.createElement('button');
      button.textContent = title;
      button.setAttribute('aria-pressed',String(i===selectedFile));
      button.onclick = () => {selectedFile=i; render();};
      return button;
    }));
    const heading = document.createElement('h3');
    heading.textContent = titles[selectedFile];
    const paragraphs = documents(record)[selectedFile].map(line=>{
      const p=document.createElement('p'); p.textContent=line; return p;
    });
    el('repo-document').replaceChildren(heading,...paragraphs);
    const latest = state.versions.at(-1);
    const unchanged = JSON.stringify(latest) === JSON.stringify(state.draft);
    el('repo-publish').disabled = !!version || !state.draft.reason || unchanged;
    el('repo-status').textContent = version || unchanged ? 'Published · SRC-01 supports REQ-001. FLOW-03 references this spec revision. Ontology proposal awaits steward review.' : state.draft.reason ? 'Owner decision recorded. Review the documents before publishing.' : 'Record the product owner’s decision before publishing.';
    if (!persistent) el('repo-status').textContent += ' Stored for this session only.';
    el('handoff-revision').textContent = latest ? 'Design brief · v'+state.versions.length : 'Design brief · Example preview';
    el('handoff-decision').textContent = latest ? latest.choice+' · '+latest.reason : 'Record an owner decision and publish to supply your own brief.';
    el('prototype-source').textContent = el('handoff-revision').textContent+' · '+(latest?.choice || 'Application list');
    document.dispatchEvent(new CustomEvent('discovery-handoff',{detail:latest?.choice}));
  }
  el('owner-choice').value = state.draft.choice;
  el('owner-reason').value = state.draft.reason;
  el('owner-review').onsubmit = event => {
    event.preventDefault();
    if (!el('owner-reason').value.trim()) return;
    Object.assign(state.draft,{choice:el('owner-choice').value,reason:el('owner-reason').value.trim()});
    revision='draft';save();render();location.hash='requirements';
  };
  el('repo-revision').onchange = event => { revision=event.target.value;render(); };
  el('repo-publish').onclick = () => {
    state.versions.push(structuredClone(state.draft));
    const version=state.versions.length;
    state.graphRevisions ||= {};
    state.graphRevisions[version]=Object.fromEntries(traces.map(trace=>{
      const [from,relation,to,nextRelation,target]=trace.slice(-5);
      return [trace[1],[{from,relation,to},{from:to,relation:nextRelation,to:target}]];
    }));
    revision=String(version);save();render();
  };
  el('design-finding').onsubmit = event => {
    event.preventDefault();
    const finding=el('finding-copy').value.trim();
    if (!finding) return;
    state.draft.feedback.push(finding);state.draft.reason='';el('owner-reason').value='';
    el('finding-copy').value='';revision='draft';selectedFile=0;save();render();location.hash='conversation';
  };
  document.addEventListener('discovery-citation',event=>{
    state.draft.web=event.detail;revision='draft';save();render();
  });
  document.addEventListener('discovery-library-query',event=>{
    el('prior-query').value = event.detail.query;
    search();
    const matches = library.filter(row=>row.join(' ').toLowerCase().includes(event.detail.query));
    event.detail.results.push(...matches.map(row=>row[0]));
  });
  el('prior-query').oninput=search;
  search();render();
})();
