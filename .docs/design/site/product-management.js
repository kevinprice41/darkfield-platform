"use strict";

const exampleIdea = "Let applicants return to an unfinished intake form without starting over.";
const exampleSources = [
  {
    id: "SRC-01", name: "Applicant interviews.md", kind: "Interview notes",
    text: "I stopped halfway through to find an attachment. When I came back the next day the form was blank.\n\nI want to start on my laptop and finish on my phone."
  },
  {
    id: "SRC-02", name: "Intake support requests.txt", kind: "Support evidence",
    text: "Applicants ask whether their application went through after closing the form. The interface does not distinguish an unfinished draft from a submitted application.\n\nSupport cannot reliably tell applicants when an unfinished draft expires."
  },
  {
    id: "SRC-03", name: "Data handling policy.txt", kind: "Policy constraint",
    text: "Draft application data is only accessible to the signed-in applicant who owns it. Unfinished drafts expire after seven days of inactivity. A submitted application follows the separate application retention policy."
  }
];
const existing = {
  goal: { id: "GOAL-01", name: "Improve intake completion", type: "Goal", info: "Track the share of started intakes that result in a submission. Establish the baseline before setting a target." },
  capability: { id: "CAP-07", name: "Application intake", type: "Capability", info: "The existing catalog links Application intake to authenticated applicants and submitted applications. The sample catalog has no representation of work in progress." }
};
const change = {
  base: "1.0", version: "1.1",
  type: "ApplicationDraft",
  definitions: "An unfinished intake owned by an authenticated applicant. Track its ID, last activity, and status. Valid transitions are In progress → Submitted or In progress → Expired.",
  edges: [
    "Applicant · OWNS_DRAFT · ApplicationDraft",
    "ApplicationDraft · BECOMES · Application"
  ],
  rules: "Only the owner may access an active draft. Expiration follows the approved requirements and applies to unfinished drafts. The submitted application retains its own identity and retention rules."
};
const rules = [
  {
    key: "resume", title: "Resume an unfinished intake",
    words: /\b(unfinished|blank|starting over|start over|resume|finish on|halfway)\b/i,
    finding: "Applicants lose progress when they leave intake or switch devices.",
    hypothesis: "Allowing resumption will reduce restarts and improve intake completion.",
    requirement: "A signed-in applicant can reopen their own active draft and continue from the last saved step.",
    acceptance: "Given an applicant saves step two and leaves, when they sign in again on another device and open the draft, the form restores their saved fields and last saved step."
  },
  {
    key: "status", title: "Show draft and submission status",
    words: /\b(went through|distinguish|status|confirmation)\b/i,
    finding: "Applicants need to know whether work is saved or actually submitted.",
    hypothesis: "A clear status will reduce submission-related support requests.",
    requirement: "The intake experience displays Draft until the application is submitted successfully. It then displays Submitted and a confirmation.",
    acceptance: "Given the applicant saves without submitting, the status is Draft. When submission succeeds, the status becomes Submitted and the confirmation appears."
  },
  {
    key: "ownership", title: "Restrict draft access to the owner",
    words: /\b(only accessible|owns it|owner|unauthorized|permissions)\b/i,
    finding: "Drafts contain application data that the owning applicant alone may access.",
    hypothesis: "Draft access should follow authenticated ownership.",
    requirement: "Only the authenticated owner can read or update an active application draft.",
    acceptance: "Given two signed-in applicants, when one attempts to open the other’s draft, access is denied and no draft content is returned."
  },
  {
    key: "expiry", title: "Expire abandoned drafts",
    words: /\b(expires?|expiry|expiration|retention|inactivity)\b/i,
    finding: "Support needs a clear expiration rule and the sample policy sets a limit on draft retention.",
    hypothesis: "Showing the rule before users leave will set expectations about resuming later.",
    requirement: "Tell applicants when unfinished drafts expire and prevent resumption after the retention window.",
    acceptance: "Given a draft has been inactive for the policy window, opening it shows that it expired and leaves any submitted application unaffected."
  }
];
const scenes = [
  {
    title: "The evidence behind the idea",
    copy: "Start with the outcome in mind. Add the idea in your own words and attach the evidence the agent should work from.",
    owner: "Product manager", output: "Discovery brief",
    artifacts: "Idea, source inventory and the question the agent will investigate.",
    gate: "The brief has a question or a source. Each attachment has an origin and a stable source ID.",
    extension: "Research and feedback connectors can produce the same SourceDocument record as a manual upload."
  },
  {
    title: "A discovery run with citations",
    copy: "Watch the agent read the brief, check the existing catalog, and turn relevant passages into findings. Select a citation to inspect the source.",
    owner: "Discovery agent and product manager", output: "Findings and open questions",
    artifacts: "Input snapshot, passages, catalog matches, findings and candidate requirements.",
    gate: "Separate what sources say from hypotheses. Keep gaps visible before the draft moves to review.",
    extension: "A permitted search plugin can add evidence. Record its source, locator and access scope on the run."
  },
  {
    title: "A product spec ready for review",
    copy: "Decide which requirements to keep. Edit what each one asks the product to do and how the team will know it works.",
    owner: "Product manager", output: "Selected requirements",
    artifacts: "Stable requirement IDs, priority, behavior, acceptance criteria and source links.",
    gate: "Each selected requirement has testable acceptance criteria and at least one source or the intake idea as its basis.",
    extension: "A work tracking adapter can sync approved requirement IDs downstream after publication."
  },
  {
    title: "The spec becomes part of the graph",
    copy: "Preview the graph change, then publish the selected requirements as a versioned product spec. Select a node to inspect its provenance.",
    owner: "Product manager", output: "Versioned spec and graph records",
    artifacts: "Specification revision, requirements, discovery run and links to sources and the existing capability.",
    gate: "Publication records the approved revision. Design and Architecture can reference the requirement IDs.",
    extension: "A publication adapter can write the spec and deliver a graph event keyed by the same spec ID and revision."
  },
  {
    title: "A new concept in the ontology",
    copy: "The spec adds records to the graph. This separate review changes the vocabulary by introducing a reusable domain concept.",
    owner: "Ontology steward", output: "Versioned schema change",
    artifacts: "Type definition, allowed relations, lifecycle rules and the motivating requirement.",
    gate: "The steward checks existing concepts, relation endpoints and compatibility before accepting the extension.",
    extension: "Domain plugins can propose types with a namespace and schema version. Shared relation contracts stay available to all stages."
  }
];
const stage = document.querySelector("#stage");
const diagram = document.querySelector("#diagram");
const context = document.querySelector("#context");
const notice = document.querySelector("#notice");
const route = document.querySelector(".route");
const sourceDialog = document.querySelector("#source-dialog");
const storageKey = "red-rover.product-management.v1";
let store = readStore();
let sessionStorageOnly = false;
let idea = exampleIdea;
let sources = structuredClone(exampleSources);
let sourceIndex = exampleSources.length;
let scene = 0;
let run = null;
let draft = [];
let problem = "";
let measure = "";
let reviewScope = "Authenticated intake";
let publication = null;
let selectedNode = "";
let branchParent = "";
let runProgress = 0;
let running = false;
let diagramItem = 0;

function readStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.specs) && Array.isArray(saved?.schemas)) return saved;
  } catch {
    // The presentation also runs as a file where storage can be unavailable.
  }
  return { specs: [], schemas: [] };
}

function saveStore(update) {
  store = update(sessionStorageOnly ? store : readStore());
  if (sessionStorageOnly) return false;
  try {
    localStorage.setItem(storageKey, JSON.stringify(store));
    return true;
  } catch {
    sessionStorageOnly = true;
    return false;
  }
}

function html(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function docButton(id) {
  return `<button type="button" class="source-link" data-source="${html(id)}">${html(id)}</button>`;
}

function say(message) {
  notice.textContent = message;
}

function sceneHead(label) {
  const entry = scenes[scene];
  return `<header class="scene-head"><div class="eyebrow">${label}</div><h2 id="scene-title" tabindex="-1">${entry.title}</h2><p>${entry.copy}</p></header>`;
}

function actions(body) {
  return `<div class="actions">${body}</div>`;
}

function go(index, focus = true) {
  if (running || (index >= 2 && !run && !publication)) return;
  if (scene !== index) diagramItem = 0;
  scene = index;
  render();
  if (focus) document.querySelector("#scene-title").focus({ preventScroll: true });
}

function render() {
  route.querySelectorAll("[data-stage]").forEach(button => {
    const index = Number(button.dataset.stage);
    button.disabled = running || (index >= 2 && !run && !publication) || (index === 2 && !run);
    if (index === scene) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  route.style.setProperty("--progress", `${scene * 25}%`);
  const entry = scenes[scene];
  context.innerHTML = `
    <section><div class="eyebrow">Owner</div><h3>${entry.owner}</h3><p>${entry.artifacts}</p></section>
    <section><div class="eyebrow">Outcome</div><h3>${entry.output}</h3></section>
    <section class="gate"><div class="eyebrow">Exit gate</div><p>${entry.gate}</p></section>
    <section><div class="eyebrow">Extension point</div><p>${entry.extension}</p></section>`;
  renderDiagram();
  stage.innerHTML = [renderIntake, renderDiscovery, renderReview, renderPublish, renderOntology][scene]();
  stage.classList.remove("scene-in");
  requestAnimationFrame(() => stage.classList.add("scene-in"));
}

function diagramData() {
  const accepted = draft.filter(requirement => requirement.selected).length;
  const shapes = [
    [
      ["entry", "Idea", "Problem or discovery question", "The Product Manager starts a brief with the user problem, affected audience or question to investigate."],
      ["entry", "Source documents", `${sources.length} attached`, "Interviews, support requests and policies keep their own source IDs. Add your own note or plain-text file in the intake below."],
      ["process", "Discovery brief", "Idea + source inventory", "The brief supplies the run’s input snapshot. Follow a citation back to the original source and paragraph."],
      ["output", "Discovery run", "Agent trigger", "Run discovery below to queue the brief. This prototype uses local pattern matching against the sample product domain."]
    ],
    [
      ["entry", "Input snapshot", `${run?.material.length ?? 0} inputs`, "The chosen sources and idea are captured with the run so the same evidence can be reviewed later."],
      ["entry", "Capability catalog", run?.hasIntake ? "Related intake capability" : "Built-in examples", "The agent checks for overlap with existing capabilities and links to the existing product goal when it finds a match."],
      ["process", "Discovery agent", running ? `Task ${Math.min(runProgress + 1, tasks.length)} of ${tasks.length}` : "Evidence synthesis", "The agent groups relevant passages, separates hypotheses from evidence and records unanswered questions."],
      ["output", "Findings", `${running ? "Preparing evidence" : (run?.findings.length ?? 0) + " candidate findings"}`, "Product reviews the cited findings and decides which candidate requirements to take forward."]
    ],
    [
      ["entry", "Cited findings", `${run?.findings.length ?? 0} findings`, "Each candidate links to the intake idea or documents that supported it. Review can add or change those links."],
      ["entry", "Product decision", "Problem, scope and outcome", "The Product Manager owns the scope decision and names the measure that will show whether the change worked."],
      ["process", "Requirements review", `${accepted} selected`, "Rewrite requirements, set priority, or leave one out of the approved scope. Each selected requirement needs testable acceptance criteria."],
      ["output", "Product spec", "Draft for approval", "The selected set becomes the spec preview. Approve and publish from the next scene to create a saved revision."]
    ],
    [
      ["entry", "Reviewed requirements", `${publication?.requirements.length ?? accepted} selected`, "Each requirement keeps its ID, behavior, acceptance criteria and source links in the published revision."],
      ["entry", "Evidence and decisions", "Source lineage", "The discovery run records which inputs it read. The graph connects requirements directly to their supporting sources."],
      ["process", "Spec publication", publication ? `Revision ${publication.revision} saved` : "Awaiting approval", "The reference architecture pairs transactional persistence with a graph. In the local preview, both views are derived from the same versioned snapshot."],
      ["output", "Knowledge graph", "Typed nodes and links", "Open the graph inspector below to traverse the spec, requirements, sources, goal and existing capability."]
    ],
    [
      ["entry", "Approved requirement", "Draft resumption", "The example requirement needs a way to distinguish an unfinished intake from a submitted application."],
      ["entry", "Current ontology", "Applicant and Application", "The catalog already has these two concepts. A new type should reuse their identities and existing relationships."],
      ["process", "Schema review", "Type, relations and lifecycle", "The ontology steward reviews ApplicationDraft and the proposed ownership and transition relationships."],
      ["output", "Ontology extension", "ApplicationDraft", "This separate approval adds a reusable type definition. Actual draft instances would enter the graph when the application runs."]
    ]
  ];
  return shapes[scene];
}

function renderDiagram(focus = false) {
  const data = diagramData();
  function cell(index) {
    const [category, name, status] = data[index];
    return `<button type="button" class="diagram-node ${category}" data-diagram="${index}" aria-pressed="${index === diagramItem}"><strong>${html(name)}</strong><small>${html(status)}</small></button>`;
  }
  diagram.innerHTML = `<div class="flow-visual" data-scene="${scene}">
    <div class="diagram-group"><span class="tag">Inputs</span>${cell(0)}${cell(1)}</div>
    <span class="signal" aria-hidden="true"><i></i></span>
    <div class="diagram-group"><span class="tag">Process</span>${cell(2)}</div>
    <span class="signal" aria-hidden="true"><i></i></span>
    <div class="diagram-group"><span class="tag">Output</span>${cell(3)}</div>
    <p class="diagram-caption"><strong>${html(data[diagramItem][1])}</strong> ${html(data[diagramItem][3])}</p>
  </div>`;
  if (focus) diagram.querySelector(`[data-diagram="${diagramItem}"]`).focus({ preventScroll: true });
}

diagram.addEventListener("click", event => {
  const node = event.target.closest("[data-diagram]");
  if (!node) return;
  diagramItem = Number(node.dataset.diagram);
  renderDiagram(true);
});

function renderIntake() {
  return sceneHead("01 / Intake") + `
    <div class="stack">
      <label class="field">Product idea or discovery question
        <textarea id="idea" rows="2" maxlength="2000" placeholder="What problem should discovery investigate?">${html(idea)}</textarea>
      </label>
      <div>
        <div class="tools"><h3>Source material</h3><span class="tag">${sources.length} attached</span></div>
        <ul class="source-list">${sources.map(source => `
          <li><button class="quiet" data-source="${source.id}"><span class="tag">${source.id} / ${html(source.kind)}</span>${html(source.name)}</button>
          <button class="quiet" data-remove="${source.id}" aria-label="Remove ${html(source.name)}">Remove</button></li>`).join("")}</ul>
        ${sources.length ? "" : '<p class="subtle">Add a document, or start with the idea alone.</p>'}
      </div>
      <details><summary>Add a document or research note</summary>
        <form id="source-form" class="stack">
          <label class="field">Title<input name="name" placeholder="Interview, policy, feedback or research" maxlength="100" required></label>
          <label class="field">Document text<textarea name="copy" rows="4" maxlength="16000" required></textarea></label>
          <div><button type="submit">Attach note</button></div>
        </form>
        <label class="field">Or upload text files<input id="upload" type="file" accept=".txt,.md,.csv,.json,.tsv,.log" multiple></label>
        <p class="subtle">Files stay in this browser. For PDFs or slides, paste the relevant excerpts.</p>
      </details>
    </div>
    ${actions('<button data-action="example">Reset to example</button><button data-action="saved">Open saved spec</button><button class="primary" data-action="run">Run discovery →</button>')}`;
}

function addSource(name, text, kind) {
  sources.push({ id: "SRC-" + String(++sourceIndex).padStart(2, "0"), name, text, kind });
}

const tasks = [
  ["Read the intake", "Snapshot the idea and the attached sources. Keep the paragraph location on each excerpt."],
  ["Look for existing product context", "Check the built-in capability catalog for a related goal and past work."],
  ["Synthesize evidence", "Group matching excerpts, record their sources and flag uncovered questions."],
  ["Draft requirements", "Propose behavior and acceptance criteria for product review."]
];

function analyze(brief, documents) {
  const material = brief ? [{ id: "IDEA-01", name: "Intake idea", kind: "Product idea", text: brief }, ...documents] : documents;
  const passages = material.flatMap(source => source.text.split(/\n+/).map((text, index) => ({
    id: source.id, location: index + 1, text: text.trim()
  })).filter(passage => passage.text));
  const hasIntake = passages.some(passage => /\b(intake|applicants?|application|draft)\b/i.test(passage.text));
  const applicableRules = hasIntake ? rules : [];
  const findings = applicableRules.map(rule => ({
    ...rule, excerpts: passages.filter(passage => rule.words.test(passage.text)).slice(0, 5)
  })).filter(finding => finding.excerpts.length);
  const expiry = passages.find(passage => /seven days of inactivity|7 days of inactivity/i.test(passage.text));
  const retentionConflict = passages.some(passage => /\b(?:\d+|one|two|three|four|five|six|eight|nine|ten|fourteen|thirty) days? of inactivity/i.test(passage.text) && !/\b7 days of inactivity/i.test(passage.text));
  const covered = new Set(findings.flatMap(finding => finding.excerpts.map(excerpt => excerpt.id)));
  const questions = [];
  if (hasIntake) {
    questions.push("What share of started intakes currently convert to a submission? Establish the baseline before setting a target.");
    if (retentionConflict) questions.push("Confirm which draft retention window applies. More than one timing cue may be present.");
    else if (!expiry) questions.push("Confirm the applicable retention window with the policy owner before accepting a time limit.");
    questions.push("When is progress saved, and what should happen if a save does not complete?");
  }
  if (!findings.length) questions.push("What observable user problem do the sources establish? Add evidence or draft a requirement with a source in Review.");
  const uncovered = material.filter(source => !covered.has(source.id));
  return { id: "RUN-" + Date.now().toString(36).toUpperCase(), brief, material, hasIntake, findings, questions, uncovered, expiry: expiry && !retentionConflict };
}

function beginDiscovery() {
  const brief = idea.trim();
  if (!brief && !sources.length) {
    say("Add an idea or a document before running discovery.");
    document.querySelector("#idea")?.focus();
    return;
  }
  run = analyze(brief, structuredClone(sources));
  publication = null;
  selectedNode = "";
  diagramItem = 0;
  draft = run.findings.map(finding => {
    const expiry = finding.key === "expiry" && run.expiry;
    return {
      id: "REQ-" + String(rules.indexOf(rules.find(rule => rule.key === finding.key)) + 1).padStart(3, "0"),
      key: finding.key,
      title: finding.title, selected: true,
      priority: ["status", "expiry"].includes(finding.key) ? "Should" : "Must",
      behavior: expiry ? "Tell applicants that an unfinished draft expires after seven days of inactivity and prevent resumption after expiration." : finding.requirement,
      acceptance: expiry ? "Given seven days of inactivity, when the owner opens the draft, the intake reports it has expired. Any submitted application remains available under its own policy." : finding.acceptance,
      sources: [...new Set(finding.excerpts.map(excerpt => excerpt.id))]
    };
  });
  problem = run.hasIntake ? "Applicants lose progress or cannot tell whether an intake was submitted." : run.brief;
  measure = run.hasIntake ? "Track submissions as a share of started intakes. Establish a baseline before agreeing on a target." : "";
  reviewScope = run.hasIntake ? "Authenticated application intake" : "";
  runProgress = 0;
  scene = 1;
  running = true;
  say("Discovery started.");
  render();
  document.querySelector("#scene-title").focus({ preventScroll: true });
  scheduleTask();
}

function scheduleTask() {
  const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 440;
  setTimeout(() => {
    runProgress += 1;
    updateRunLog();
    renderDiagram();
    if (runProgress < tasks.length) scheduleTask();
    else {
      running = false;
      say("Discovery complete. Findings are ready to review.");
      render();
    }
  }, delay);
}

function runRows() {
  return tasks.map(([name, copy], index) => {
    const state = index < runProgress ? "Done" : index === runProgress ? "Running" : "Queued";
    const className = index < runProgress ? "done" : index === runProgress ? "active" : "";
    return `<li><span class="tag ${className}">${state}</span><div><strong>${name}</strong><p>${copy}</p></div></li>`;
  }).join("");
}

function updateRunLog() {
  const log = document.querySelector(".run-list");
  if (log) log.innerHTML = runRows();
}

function renderDiscovery() {
  const head = sceneHead("02 / Agent run");
  if (!run) return head + '<p>Add a brief or source to start discovery.</p>' + actions('<button data-stage="0">← Intake</button>');
  const log = `<div class="playback"><header class="mono">Discovery agent / ${run.id} / local simulation</header>
    <ol class="run-list">${runRows()}</ol></div>`;
  if (running) return head + log;
  const hits = run.hasIntake
    ? `<p><strong>${existing.capability.id}</strong> · ${existing.capability.name} already serves ${existing.goal.name}. ${existing.capability.info}</p>`
    : "<p>No match in the built-in example catalog. Confirm the initiative's product and related capabilities during review.</p>";
  const findings = run.findings.map(finding => `<li>
    <strong>${html(finding.finding)}</strong>
    <p><span class="tag">Hypothesis</span> ${html(finding.hypothesis)}</p>
    ${finding.excerpts.slice(0, 3).map(excerpt => `<p>${docButton(excerpt.id)} <span class="tag">¶${excerpt.location}</span> “${html(excerpt.text.length > 275 ? excerpt.text.slice(0, 272) + "…" : excerpt.text)}”</p>`).join("")}
  </li>`).join("");
  const uncovered = run.uncovered.length
    ? `<p class="subtle">Unmapped inputs for manual review: ${run.uncovered.map(source => docButton(source.id)).join(" ")}</p>`
    : "";
  return head + `<div class="stack">${log}
    <div class="notice-box"><span class="tag amber">Catalog lookup</span>${hits}</div>
    <div><h3>Evidence and hypotheses</h3><p class="subtle">This simulation proposes findings from intake-related cues. Review the passages before accepting any inference.</p><ul class="findings">${findings}</ul>${findings ? "" : "<p>No built-in findings matched this material.</p>"}${uncovered}</div>
    <div class="notice-box"><h3>Open questions</h3><ul>${run.questions.map(question => `<li>${html(question)}</li>`).join("")}</ul></div>
  </div>` + actions('<button data-stage="0">← Intake</button><button class="primary" data-stage="2">Review requirements →</button>');
}

function renderReview() {
  const requirements = draft.map(requirement => `
    <fieldset class="requirement stack" data-requirement="${requirement.id}">
      <legend><label class="pick"><input type="checkbox" name="selected" ${requirement.selected ? "checked" : ""}> Include ${requirement.id}</label></legend>
      <div class="cols">
        <label class="field">Requirement title<input name="title" maxlength="180" value="${html(requirement.title)}"></label>
        <label class="field">Priority<select name="priority">${["Must", "Should", "Could"].map(priority => `<option ${priority === requirement.priority ? "selected" : ""}>${priority}</option>`).join("")}</select></label>
      </div>
      <label class="field">Required behavior<textarea name="behavior" rows="2" maxlength="3000">${html(requirement.behavior)}</textarea></label>
      <label class="field">Acceptance criteria<textarea name="acceptance" rows="2" maxlength="3000">${html(requirement.acceptance)}</textarea></label>
      <div class="citations"><span class="tag">Evidence</span> ${requirement.sources.map(docButton).join("")}</div>
      <details><summary>Choose evidence</summary>
        <div class="stack">${run.material.map(source => `<label><input type="checkbox" name="evidence" value="${source.id}" ${requirement.sources.includes(source.id) ? "checked" : ""}> ${html(source.name)}</label>`).join("")}</div>
      </details>
    </fieldset>`).join("");
  return sceneHead("03 / Product review") + `
    <div class="stack">
      <div class="cols">
        <label class="field">Problem statement<textarea id="problem" rows="2" maxlength="2000">${html(problem)}</textarea></label>
        <label class="field">Outcome measure<textarea id="measure" rows="2" maxlength="2000" placeholder="How will we evaluate the outcome?">${html(measure)}</textarea></label>
      </div>
      <label class="field">Scope<input id="scope" maxlength="200" value="${html(reviewScope)}" placeholder="Which experience is in scope?"></label>
      ${requirements || '<p class="subtle">Draft a requirement from the attached evidence.</p>'}
      <div><button data-action="add-requirement">+ Add requirement</button></div>
    </div>` + actions('<button data-stage="1">← Findings</button><button class="primary" data-action="preview">Preview publication →</button>');
}

function approvalError() {
  if (!problem.trim() || !measure.trim() || !reviewScope.trim()) return "Complete the problem, outcome measure and scope.";
  const selected = draft.filter(requirement => requirement.selected);
  if (!selected.length) return "Select at least one requirement.";
  const incomplete = selected.find(requirement =>
    !requirement.title.trim() || !requirement.behavior.trim() || !requirement.acceptance.trim() || !requirement.sources.length);
  return incomplete ? `Complete ${incomplete.id} and link its evidence.` : "";
}

function specPreview() {
  const recent = store.specs.findLast(spec => spec.lineage === run.id);
  const continuing = Boolean(recent);
  const id = continuing ? recent.id : "PRD-" + run.id.slice(4);
  return {
    id, revision: continuing ? recent.revision + 1 : 1, lineage: run.id,
    title: run.hasIntake ? "Application intake requirements" : "Product requirements",
    problem: problem.trim(), measure: measure.trim(), scope: reviewScope.trim(),
    goal: run.hasIntake ? existing.goal : null,
    capability: run.hasIntake ? existing.capability : null,
    sources: run.material,
    discovery: {
      id: run.id,
      questions: run.questions,
      findings: run.findings.map(({ key, finding, hypothesis, excerpts }) => ({ key, finding, hypothesis, excerpts }))
    },
    requirements: draft.filter(requirement => requirement.selected).map(requirement => ({
      ...requirement, title: requirement.title.trim(), behavior: requirement.behavior.trim(), acceptance: requirement.acceptance.trim()
    }))
  };
}

function graphFor(spec) {
  const nodes = [
    { id: spec.id, name: spec.title, type: "ProductSpec", info: spec.problem, metadata: `Revision ${spec.revision} · ${spec.scope}`, detail: spec.measure },
    { id: spec.discovery.id, name: "Discovery run", type: "DiscoveryRun", info: "Source snapshot and agent findings for this revision.", detail: spec.discovery.questions.join(" ") }
  ];
  const edges = [{ from: spec.id, name: "BASED_ON", to: spec.discovery.id }];
  if (spec.goal && spec.capability) {
    nodes.push(spec.goal, spec.capability);
    edges.push({ from: spec.id, name: "ADVANCES", to: spec.goal.id }, { from: spec.id, name: "EXTENDS", to: spec.capability.id });
  }
  for (const requirement of spec.requirements) {
    nodes.push({ id: requirement.id, name: requirement.title, type: "Requirement", info: requirement.behavior, detail: requirement.acceptance, metadata: requirement.priority });
    edges.push({ from: spec.id, name: "CONTAINS", to: requirement.id });
    for (const sourceId of requirement.sources) {
      edges.push({ from: requirement.id, name: "SUPPORTED_BY", to: sourceId });
    }
  }
  for (const source of spec.sources) {
    nodes.push({ id: source.id, name: source.name, type: source.id === "IDEA-01" ? "ProductIdea" : "SourceDocument", info: source.text, source: true, metadata: source.kind });
    edges.push({ from: spec.discovery.id, name: "READ", to: source.id });
  }
  return { nodes, edges };
}

function nodeButton(node, current) {
  return `<button data-node="${html(node.id)}" aria-pressed="${node.id === current}">${html(node.id)} · ${html(node.name)}</button>`;
}

function renderGraph(spec) {
  const { nodes, edges } = graphFor(spec);
  const lookup = new Map(nodes.map(node => [node.id, node]));
  const active = lookup.get(selectedNode) ?? nodes[0];
  const references = edges.filter(edge => edge.from === active.id || edge.to === active.id);
  const connected = edges.filter(edge => edge.from === spec.id);
  const activeBranch = ["Requirement", "DiscoveryRun"].includes(active.type)
    ? active.id
    : active.source ? edges.find(edge => edge.to === active.id && edge.from === branchParent)?.from : null;
  const branch = edges.filter(edge => edge.from === activeBranch && ["READ", "SUPPORTED_BY"].includes(edge.name));
  const reused = Number(Boolean(spec.goal)) + Number(Boolean(spec.capability));
  return `<div class="tools"><span class="tag purple">${nodes.length - reused} new graph records</span><span class="tag">${reused} reused</span><span class="tag">${edges.length} relationships</span></div>
    <div class="graph-layout">
      <div class="graph">
        <div class="origin">${nodeButton(nodes[0], active.id)}</div>
        ${connected.map(edge => `<span class="edge">${edge.name} ↓</span>${nodeButton(lookup.get(edge.to), active.id)}
          ${branch.filter(item => item.from === edge.to).map(item => `<div class="graph-branch" data-branch="${edge.to}"><div class="edge">${item.name} ↓</div>${nodeButton(lookup.get(item.to), active.id)}</div>`).join("")}`).join("")}
      </div>
      <div class="inspector" id="node-inspector">
        <span class="tag purple">${active.type} / ${html(active.id)}</span>
        <h3>${html(active.name)}</h3>
        ${active.metadata ? `<p class="tag">${html(active.metadata)}</p>` : ""}
        <p>${html(active.info.length > 400 ? active.info.slice(0, 397) + "…" : active.info)}</p>
        ${active.detail ? `<p><strong>${active.type === "Requirement" ? "Acceptance" : active.type === "ProductSpec" ? "Outcome measure" : "Open questions"}</strong> ${html(active.detail)}</p>` : ""}
        ${active.source ? `<p>Open full source ${docButton(active.id)}</p>` : ""}
        <ul>${references.map(edge => `<li><code>${html(edge.from)} ${edge.name} ${html(edge.to)}</code></li>`).join("")}</ul>
      </div>
    </div>`;
}

function renderPublish() {
  const head = sceneHead("04 / Versioned publication");
  if (!publication && approvalError()) {
    return head + `<p>${html(approvalError())}</p>` + actions('<button data-stage="2">← Review</button>');
  }
  const spec = publication ?? specPreview();
  return head + `<div class="stack">
    <div class="tools"><span class="tag purple">${spec.id} / revision ${spec.revision}</span><span class="tag">${publication ? "Published" : "Proposed changes"}</span></div>
    ${renderGraph(spec)}
    ${publication ? `<section class="notice-box"><div class="eyebrow">Product Design input · ${html(spec.id)} / revision ${spec.revision}</div>
    <h3>Design brief</h3><p>${html(spec.problem)}</p><dl><dt>Scope</dt><dd>${html(spec.scope)}</dd>
    <dt>Success measure</dt><dd>${html(spec.measure)}</dd></dl>
    <h3>Flows to prototype and validate</h3>
    ${spec.requirements.map(req => `<details><summary>${html(req.id)} · ${html(req.title)}</summary><p>${html(req.behavior)}</p><strong>Acceptance criteria</strong><p>${html(req.acceptance)}</p></details>`).join("")}
    <p><a href="design-narrative.html#product-design/detail">Continue to Product Design →</a></p></section>` : ""}
    <div class="notice-box"><h3>${publication ? "Available for design handoff" : "Publication contract"}</h3>
    <p>The reference pattern stores the approved spec and revision in a transactional store and projects typed links into the graph. Both records share a spec ID and revision. In this preview, publication stores the spec snapshot in the browser and derives the graph from it.</p></div>
  </div>` + actions(publication
    ? '<button data-action="download">Download requirements JSON</button><button class="primary" data-stage="4">Review ontology →</button>'
    : '<button data-stage="2">← Review</button><button class="primary" data-action="publish">Approve and publish</button>');
}

function renderOntology() {
  const head = sceneHead("05 / Ontology stewardship");
  if (!publication) {
    return head + '<p>Publish the requirements first so the ontology proposal can cite the approved revision.</p>' + actions('<button class="primary" data-stage="3">← Publication</button>');
  }
  const motivating = publication.requirements.find(requirement => requirement.key === "resume");
  if (!motivating) {
    return head + '<p>This spec contains no approved draft-resumption requirement. Its requirements and evidence use the existing vocabulary. A domain type proposal would need a concrete lifecycle or relationship that the existing vocabulary cannot represent.</p>' + actions('<button data-stage="3">← Published spec</button>');
  }
  const recorded = store.schemas.find(schema => schema.type === change.type);
  return head + `
    <div class="schema">
      <span class="tag purple">${recorded ? "Accepted vocabulary" : "Proposed vocabulary"} / v${change.version}</span>
      <h3>${change.type}</h3><p>${change.definitions}</p><p>${change.rules}</p>
      <ul>${change.edges.map(edge => `<li><code>${edge}</code></li>`).join("")}</ul>
      <p><strong>Motivation</strong> ${recorded ? html(recorded.motivation) : `${publication.id} rev ${publication.revision} / ${motivating.id}`}</p>
    </div>
    <div class="cols">
      <div class="notice-box"><h3>Before / v${change.base}</h3><p>The sample model connects an Applicant to a submitted Application. It has no type for the draft lifecycle.</p></div>
      <div class="notice-box"><h3>After / v${change.version}</h3><p>Design can model draft states. Architecture can use ownership and lifecycle constraints in the domain contract. Existing Applicant and Application records retain their identifiers.</p></div>
    </div>
    <p class="subtle">Schema publication adds a type and relationship definitions. Draft instances would come from intake events once the feature exists.</p>`
    + actions('<button data-stage="3">← Published spec</button>' + (recorded
      ? '<a class="link-button primary" href="design-narrative.html#product-design/detail">Continue to Product Design →</a>'
      : '<button class="primary" data-action="publish-schema">Accept ontology v1.1</button>'));
}

function showSource(id) {
  const source = (scene >= 3 ? publication?.sources : null)?.find(item => item.id === id)
    ?? (scene > 0 ? run?.material : sources)?.find(item => item.id === id);
  if (!source) return;
  document.querySelector("#source-meta").textContent = `${source.id} / ${source.kind}`;
  document.querySelector("#source-title").textContent = source.name;
  document.querySelector("#source-copy").textContent = source.text;
  sourceDialog.showModal();
}

function downloadSpec() {
  const json = JSON.stringify({ ...publication, graph: graphFor(publication) }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${publication.id}-r${publication.revision}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const actionHandlers = {
  example() {
    idea = exampleIdea;
    sources = structuredClone(exampleSources);
    sourceIndex = exampleSources.length;
    say("Example idea and three sources restored.");
    go(0);
  },
  saved() {
    const latest = (sessionStorageOnly ? store : readStore()).specs.at(-1);
    if (!latest) {
      say("No published spec is available in this browser yet.");
      return;
    }
    publication = latest;
    selectedNode = "";
    go(3);
  },
  run: beginDiscovery,
  "add-requirement"() {
    const id = "REQ-" + String(Math.max(0, ...draft.map(requirement => Number(requirement.id.slice(4)))) + 1).padStart(3, "0");
    draft.push({ id, key: "manual", title: "", behavior: "", acceptance: "", priority: "Should", selected: true, sources: [] });
    render();
    stage.querySelector(`[data-requirement="${id}"] input[name="title"]`).focus();
  },
  preview() {
    const error = approvalError();
    if (error) return say(error);
    publication = null;
    selectedNode = "";
    say("Graph preview is based on the selected requirements.");
    go(3);
  },
  publish() {
    if (publication || approvalError()) return;
    publication = { ...specPreview(), publishedAt: new Date().toISOString() };
    const spec = publication;
    const saved = saveStore(current => ({ ...current, specs: [...current.specs, spec] }));
    say(saved ? `${spec.id} revision ${spec.revision} saved in this browser.` : `${spec.id} published for this session. Download the JSON to keep a copy.`);
    go(3);
  },
  download: downloadSpec,
  "publish-schema"() {
    const motivating = publication?.requirements.find(requirement => requirement.key === "resume");
    if (!motivating || store.schemas.some(schema => schema.type === change.type)) return;
    const schema = { ...change, motivation: `${publication.id} rev ${publication.revision} / ${motivating.id}` };
    const saved = saveStore(current => current.schemas.some(entry => entry.type === schema.type) ? current : { ...current, schemas: [...current.schemas, schema] });
    say(saved ? `Ontology v${change.version} accepted and saved in this browser.` : `Ontology v${change.version} accepted for this session.`);
    go(4);
  }
};

route.addEventListener("click", event => {
  const button = event.target.closest("[data-stage]");
  if (button && !button.disabled) go(Number(button.dataset.stage));
});

stage.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  const { source, remove, node, action } = button.dataset;
  if (source) return showSource(source);
  if (remove) {
    sources = sources.filter(item => item.id !== remove);
    render();
    document.querySelector("#idea").focus();
    say(`${remove} removed from the intake.`);
  }
  if (node) {
    branchParent = button.closest("[data-branch]")?.dataset.branch ?? "";
    selectedNode = node;
    render();
    stage.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  if (button.dataset.stage) go(Number(button.dataset.stage));
  if (action) actionHandlers[action]();
});

stage.addEventListener("input", event => {
  const field = event.target;
  if (field.id === "idea") idea = field.value;
  if (field.id === "problem") problem = field.value;
  if (field.id === "measure") measure = field.value;
  if (field.id === "scope") reviewScope = field.value;
  const group = field.closest("[data-requirement]");
  if (!group) return;
  const requirement = draft.find(item => item.id === group.dataset.requirement);
  if (field.name === "selected") {
    requirement.selected = field.checked;
    renderDiagram();
  }
  else if (field.name === "evidence") {
    requirement.sources = [...group.querySelectorAll('input[name="evidence"]:checked')].map(input => input.value);
    group.querySelector(".citations").innerHTML = '<span class="tag">Evidence</span> ' + requirement.sources.map(docButton).join("");
  } else if (["title", "priority", "behavior", "acceptance"].includes(field.name)) requirement[field.name] = field.value;
});

stage.addEventListener("submit", event => {
  if (event.target.id !== "source-form") return;
  event.preventDefault();
  const form = new FormData(event.target);
  const name = form.get("name").trim();
  const copy = form.get("copy").trim();
  if (!name || !copy) return say("Enter a title and document text.");
  addSource(name, copy, "Research note");
  render();
  document.querySelector("#idea").focus();
  say(`Attached ${name}.`);
});

stage.addEventListener("change", async event => {
  if (event.target.id !== "upload") return;
  const files = [...event.target.files];
  const sessionSources = sources;
  const results = await Promise.allSettled(files.map(async file => {
    if (!/\.(txt|md|csv|json|tsv|log)$/i.test(file.name) || file.size > 500_000) throw new Error("Unsupported file");
    const content = (await file.text()).trim();
    if (!content) throw new Error("Empty file");
    return { name: file.name, content };
  }));
  if (sources !== sessionSources) return;
  const accepted = results.filter(result => result.status === "fulfilled");
  accepted.forEach(({ value }) => addSource(value.name, value.content, "Uploaded document"));
  if (scene === 0) render();
  const skipped = files.length - accepted.length;
  say(`Attached ${accepted.length} file(s).${skipped ? ` Skipped ${skipped} empty, unreadable or unsupported file(s). Use text files up to 500 KB.` : ""}`);
});

document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || sourceDialog.open) return;
  if (event.target.closest("input, textarea, select, [contenteditable]")) return;
  const index = scene + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0);
  const button = route.querySelector(`[data-stage="${index}"]`);
  if (index !== scene && button && !button.disabled) {
    event.preventDefault();
    go(index);
  }
});

render();
