// Each lens follows the same illustrative change across independently maintained records.
(() => {
  const views = [
    ['Select the enhancement workflow',
      'The harness maintainer versions the workflow, skills and tools. For a boundary-crossing change, the router picks an enhancement workflow. Its agent uses a read-only CodeMode query to gather the affected operation, decision and callers before editing.',
      'Workflow targets operation → Submission.resumeDraft'],
    ['Find the product capability',
      'The product team links REQ-014 and the FLOW-03 design artifact to the Submission entity and its resumeDraft operation. The product capability registry links the customer-facing agent and shared UI component to this operation. The approved documents stay in the versioned repository.',
      'Operation follows decision → ADR-007'],
    ['Read the applicable platform decision',
      'Platform owners maintain accepted and superseded decisions by scope path and service archetype. Here ADR-007 requires the Submission API to check draft ownership when the BFF requests recovery. Its scope identifies the repository the coding agent needs to inspect.',
      'Decision governs service → Submission API → intake-api repository'],
    ['Verify the code at a revision',
      'The repository indexer extracts files, symbols and callers at each commit. The agent checks the current recovery handler and TEST-52 against the approved requirement. The merged change links the passing run, release and deployment back to the ticket.',
      'TEST-52 verifies → REQ-014 · deployment evidence returns to the workflow']
  ];
  const network = document.querySelector('#factory-network');
  const branches = [
    { x: 30, y: 25, color: '#b47c4b', name: 'SDLC registry', nodes: ['Enhancement workflow', 'CodeMode skill'], relation: 'uses' },
    { x: 640, y: 25, color: '#356566', name: 'Software domain', nodes: ['REQ-014 · Resume draft', 'Submission service'], relation: 'allocated to' },
    { x: 30, y: 355, color: '#385a94', name: 'Platform model', nodes: ['ADR-007 · Ownership', 'Domain API pattern'], relation: 'constrains' },
    { x: 640, y: 355, color: '#bf7b40', name: 'Repository graph', nodes: ['Recovery handler', 'TEST-52 · Resume draft'], relation: 'verified by' }
  ];
  const links = [
    ['M280 149 Q280 255 385 255', 269, 207, 'targets'],
    ['M615 255 Q720 255 720 149', 728, 207, 'belongs to'],
    ['M280 355 Q280 281 385 266', 275, 326, 'governs'],
    ['M615 266 Q720 281 720 355', 747, 326, 'implemented by'],
    ['M360 86 H640', 500, 76, 'reads domain context'],
    ['M125 149 V355', 125, 240, 'checks ADR'],
    ['M360 424 H640', 500, 414, 'applies to repository scope']
  ];
  network.innerHTML = `<defs><marker id="net-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10" fill="#c17838"/></marker></defs>
    ${links.map(([path,x,y,label]) => `<path d="${path}" class="net-edge" marker-end="url(#net-tip)"/><text x="${x}" y="${y}" class="net-label">${label}</text>`).join('')}
    <ellipse cx="500" cy="256" rx="115" ry="48" fill="#c37b3c"/><text x="500" y="248" class="net-key">SHARED OPERATION</text><text x="500" y="273" class="net-operation">resumeDraft</text>
    ${branches.map(({x,y,color,name,nodes,relation},i) => `<g transform="translate(${x} ${y})" style="--branch:${color}" data-lens="${i}" class="net-branch" role="button" tabindex="0" aria-label="Inspect ${name}">
      <rect class="net-box" width="330" height="124" rx="13"/><circle cx="23" cy="28" r="5" fill="${color}"/><text x="38" y="34" class="net-name">${name}</text>
      <path d="M24 68 V99 H63" class="net-edge" marker-end="url(#net-tip)"/><text x="39" y="69" class="net-record">${nodes[0]}</text><text x="70" y="95" class="net-relation">${relation}</text><text x="70" y="114" class="net-record">${nodes[1]}</text></g>`).join('')}`;
  const controls = [...network.querySelectorAll('[data-lens]')];
  controls.forEach(control => control.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(Number(control.dataset.lens));
    }
  }));
  function select(index) {
    const [title, copy, edge] = views[index];
    document.querySelector('#lens-title').textContent = title;
    document.querySelector('#lens-copy').textContent = copy;
    document.querySelector('#lens-edge').textContent = edge;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  document.querySelectorAll('[data-lens]').forEach(control =>
    control.addEventListener('click', () => select(Number(control.dataset.lens))));
  select(0);
})();
