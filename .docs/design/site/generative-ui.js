(() => {
  const scene = document.querySelector('#generative-ui');
  const get = name => scene.querySelector('#gui-' + name);
  const registry = {
    guidance: {name: 'Attachment guidance', version: 1, body: '<strong>Proof of address needed</strong><p>Your proof of identity is already on file.</p>'},
    summary: {name: 'Application summary', version: 2, body: '<strong>Supporting documents</strong><p>Last saved at step 2 of 3.</p><progress value="2" max="3" aria-label="Application progress"></progress>'}
  };
  let phase = 0;
  const actions = ['Approve for applicant portal','Submit for shared review','Steward: publish shared pattern','Shared pattern published'];
  const progression = [
    'The intake team proposes a checklist for missing documents.',
    'Approved locally. The intake team owns its checklist and housing document rules.',
    'Steward review: share the received, missing and needs-attention states. Keep the required document list and permissions with each product.',
    'Published to the shared registry. Compare the applicant portal and supplier onboarding using their own document lists.'
  ];
  function render() {
    const supplier = get('product').value === 'supplier';
    const docs = supplier ? ['Tax form','Insurance certificate'] : ['Identity document','Proof of address'];
    const request = get('intent');
    const checklist = {name:phase === 3 ? 'Shared checklist' : 'Intake checklist', version:1,
      body:'<strong>Your attachments</strong><ul><li>✓ '+docs[0]+' · Received</li><li>○ '+docs[1]+' · Missing</li></ul>'};
    let component = {...registry.summary};
    if (request.value === 'documents') {
      component = phase === 3 || (!supplier && phase >= 1) ? checklist :
        {...registry.guidance,body:'<strong>'+docs[1]+' needed</strong><p>Your '+docs[0].toLowerCase()+' is already on file.</p>'};
    } else if (supplier) component={...component,body:'<strong>Supplier verification</strong><p>Last saved at the insurance step.</p>'};
    const label = component.name + ' · v' + component.version;
    const card = '<div class="gui-injected">' + component.body + '</div>';
    get('selection').textContent = label;
    get('portal').textContent = supplier ? 'Supplier portal' : 'Applicant portal';
    get('title').textContent = supplier ? 'Supplier onboarding' : 'Housing assistance';
    get('question').textContent = request.selectedOptions[0].textContent;
    get('answer').textContent = request.value === 'documents' ? 'Here’s what is still needed.' : 'You can pick up at the step you saved.';
    for (const slot of ['page-slot', 'chat-slot']) get(slot).innerHTML = card;
    get('status').textContent = label + ' is mounted in the page’s task panel and in Index’s reply.';
    get('publish').textContent = actions[phase];get('publish').disabled = phase === 3;
    get('contribution').textContent = progression[phase];
  }
  get('publish').onclick = () => {
    phase=Math.min(phase+1,3);
    get('intent').value='documents';
    get('product').value=phase===3 ? 'supplier':'intake';
    render();
  };
  get('intent').onchange = get('product').onchange = render;
  render();
})();
