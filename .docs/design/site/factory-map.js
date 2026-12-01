"use strict";

const canvas = document.querySelector("#factory-map");
const pauseButton = document.querySelector("#animation-toggle");
const inspectorKey = document.querySelector("#inspector-key");
const inspectorCopy = document.querySelector("#inspector-copy");
const defaultInspector = [inspectorKey.textContent, inspectorCopy.textContent];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const phases = [
  { scene: "product-management", x: 30, y: 48, w: 477, color: "#e0791f", stage: 1, key: "01 / PRODUCT MANAGEMENT", title: "Ideation & discovery" },
  { scene: "product-design", x: 574, y: 48, w: 205, color: "#a07d5f", stage: 2, key: "02 / DESIGN", title: "Product design", note: "Prototype · design system", extra: "Design agent · colors & type" },
  { scene: "architecture", x: 1362, y: 186, w: 290, color: "#5e7bab", stage: 3, key: "03 / ARCHITECTURE", title: "Technical design", note: "Software architecture · APIs", extra: "Architect agent · cloud & language" },
  { scene: "development", x: 936, y: 524, w: 716, color: "#c57b3a", stage: 4, key: "04 / BUILD", title: "Development", note: "Coding agent · architecture boundaries + graph context", extra: "Review agent checks the patch → grill agent challenges failure cases" },
  { scene: "platform", x: 33, y: 524, w: 851, color: "#6d7e9d", stage: 5, key: "05 / TEST & RELEASE", title: "Environments", note: "Non-production → UAT → owner approval → production", extra: "Test agent → UAT agent → findings → fix & retest ↺" },
];

// The outer path carries work clockwise. The inner edges carry its provenance.
const handoffs = [
  { d: "M803 5 H868", x: 835, y: -5, label: "Brief" },
  { d: "M1507 112 V182", x: 1573, y: 171, label: "Reviewed flow" },
  { d: "M1507 489 V607" },
  { d: "M936 652 H888", x: 911, y: 641, label: "Build" },
  { d: "M33 639 Q15 639 15 621 V25 Q15 5 27 5" }
];

const artifacts = [
  {id:"registry", x:260, y:442, title:"SDLC registry", description:"The harness routes a change to a workflow and resolves its skills and tools. That workflow reads the domain operation, accepted platform decisions and repository evidence together."},
  {id:"domain", x:464, y:442, title:"Software domain", description:"A product team maps business entities to capabilities, operations and owning services. The product agent registry links to the operations its agents can call."},
  {id:"platform-model", x:890, y:442, title:"Platform model", description:"Accepted ADRs describe identity, BFF and domain API conventions by scope and service archetype. The architect checks the applicable decisions before proposing changes."},
  {id:"repo", x:1100, y:442, title:"Repository graph", description:"At a commit, the repository graph resolves the modeled operation to source symbols, callers and tests. Merge evidence links back to the requirement and release."},
  { id: "ontology", x: 680, y: 367, w: 188, title: "Ontology v1.1", ref: "version · type definitions", description: "Darkfield Engineering supplies shared types and relationships for software delivery. The storefront extends this model with products, variants, offers and merchant-defined attributes." },
  { id: "evidence", x: 367, y: 327, w: 159, title: "Source evidence", ref: "source · excerpt", description: "Ideas, interview notes, references and research stay traceable to their sources. The discovery run records which passages support the requirement." },
  { id: "requirement", x: 612, y: 327, w: 166, title: "Requirement", ref: "behavior · criteria", description: "A signed-in applicant can reopen an active draft and return to the last saved step. The approved product spec keeps the requirement ID, acceptance criteria and citations." },
  { id: "design", x: 1015, y: 327, w: 172, title: "Design flow", ref: "states · transitions", description: "The prototype shows how an applicant finds a draft, sees its status and resumes. It links back to the requirement and references the shared design system." },
  { id: "decision", x: 1240, y: 365, w: 166, title: "Architecture decision", ref: "decision · rationale", description: "The technical design records API and data contracts, draft ownership and expiration. The decision links to the designed flow and guides implementation." },
  { id: "change", x: 1240, y: 550, w: 158, title: "Change + test", ref: "commit · test result", description: "The GitHub change implements the technical design. Its CI evidence verifies that the owner can resume and that another applicant cannot open the draft." },
  { id: "release", x: 610, y: 550, w: 166, title: "Release", ref: "build · environment", description: "The release points to an immutable build and its verification evidence. Deployment records tie that build to non-production, UAT and production." },
  { id: "metric", x: 130, y: 550, w: 181, title: "Production signal", ref: "measure · observation", description: "Completion telemetry measures the share of started intakes that convert to submissions. The next discovery run can compare it with the original goal and baseline." },
  { id: "discovery", x: 130, y: 327, w: 166, title: "Discovery run", ref: "question · findings", description: "The product manager agent can bring production evidence together with source documents. It keeps cited passages and open questions for human review." }
];

const artifactRoles = {
  evidence: "PM agent · cites sources",
  requirement: "PM agent · publishes",
  design: "Design agent · prototypes",
  decision: "Architect agent · specifies",
  change: "Coding + review agents",
  release: "Test + UAT agents",
  metric: "Operations agent · observes",
  discovery: "PM agent · investigates",
  ontology: "Steward · approves schema"
};

const entities = [
  { id:"product", x:410, y:246, title:"Product", description:"A product has a stable ID, a name and merchant-defined descriptive attributes. The merchant chooses which attributes also distinguish sellable variants." },
  { id:"variant", x:680, y:246, title:"Variant", description:"Each variant belongs to one product and has a unique SKU and a value for each variant-defining attribute. Two variants of one product cannot have the same option combination." },
  { id:"offer", x:950, y:246, title:"Offer", description:"An offer prices one variant in a currency and records availability. A storefront can resolve a shopper’s selected options to a SKU and its current offer." }
];

// Paths terminate at the rim of each type. Solid arrows are named relationships.
const edges = [
  ["registry","domain","M314 442 H408",362,434,"targets"],
  ["registry","platform-model","M260 419 V395 H890 V418",550,389,"consults decisions"],
  ["registry","repo","M260 465 V501 H1100 V466",460,495,"reads code at revision"],
  ["domain","ontology","M518 447 L574 459",548,439,"extends"],
  ["ontology","platform-model","M786 459 L835 447",813,436,"defines"],
  ["platform-model","repo","M944 442 H1045",994,434,"constrains"],
  ["domain","requirement","M464 419 Q464 367 559 341",493,366,"realizes"],
  ["platform-model","decision","M944 422 Q1060 372 1184 365",1061,383,"records ADR"],
  ["repo","change","M1154 450 Q1193 465 1226 526",1174,491,"indexes"],
  ["discovery","evidence","M185 327 H311",247,317,"cites"],
  ["evidence","requirement","M422 327 H556",488,317,"supports"],
  ["requirement","design","M667 327 H959",814,317,"satisfied by"],
  ["design","decision","M1070 327 C1175 327 1240 332 1240 340",1167,321,"informs"],
  ["decision","change","M1240 389 V525",1270,490,"guides"],
  ["change","release","M1185 550 H666",931,541,"ships in"],
  ["release","metric","M555 550 H186",365,541,"measured by"],
  ["metric","discovery","M130 526 V352",198,423,"informs next run"],
  ["product","variant","M465 246 H624",545,237,"has variant"],
  ["variant","offer","M735 246 H894",815,237,"has offer"],
  ["ontology","variant","M680 429 V271",731,386,"extended by"],
  ["design","variant","M1015 303 Q1015 284 925 284 H761 Q724 284 712 270",894,298,"presents options"]
].map(([from,to,d,x,y,label]) => ({from,to,d,x,y,label}));

function textNode(x, y, copy, classes, anchor = "start") {
  const content = copy.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `<text x="${x}" y="${y}" class="${classes}" text-anchor="${anchor}">${content}</text>`;
}

const phaseRobots = {
  discovery: "logos/robot-discovery.png",
  design: "logos/robot-design.png",
  architecture: "logos/robot-architecture.png",
  development: "logos/robot-development.png",
  release: "logos/robot-release.png"
};

function robotForRole(role = "") {
  const value = role.toLowerCase();
  if (/design|prototype|experience/.test(value)) return phaseRobots.design;
  if (/architect|blueprint|contract|model/.test(value)) return phaseRobots.architecture;
  if (/cod|build|develop|review|grill|verif|plan/.test(value)) return phaseRobots.development;
  if (/test|uat|deploy|release|ops|production|customer|host/.test(value)) return phaseRobots.release;
  return phaseRobots.discovery;
}

function roverAgent(x, y, size, role) {
  return `<g class="rover-agent"><title>${role}</title><image href="${robotForRole(role)}" x="${x}" y="${y}" width="${size}" height="${size}"/></g>`;
}

function phaseMarkup(phase, i) {
  const { x, y, w, color, stage, key, title, note, extra } = phase;
  if (i === 0) {
    return `<g class="process discovery-studio" style="--phase:${color}">
      <rect class="process-frame" x="30" y="44" width="773" height="158" rx="10"/>
      <a href="#product-management" aria-label="Enter the product ideation and discovery workshop">
        <image href="logos/robot-discovery.png" x="34" y="48" width="300" height="150" preserveAspectRatio="xMidYMid meet" aria-label="Prism researches interviews, prior documentation and web sources"/>
        <rect x="337" y="48" width="460" height="94" fill="transparent"/>
        ${textNode(354,68,"PRODUCT MANAGEMENT","studio-kicker")}
        ${textNode(353,99,"Ideation & discovery","workshop-title")}
        ${textNode(354,122,"“How could someone leave and pick up where they left off?”","studio-copy")}
        ${textNode(354,142,"Explore the idea with the research agent ↗","workshop-entry")}
      </a>
      <path d="M354 154h421" stroke="#e1b996"/>
      <a href="#research">${textNode(354,176,"Research sources ↗","studio-copy")}</a>
      <a href="#conversation">${textNode(492,176,"Owner review ↗","studio-copy")}</a>
      <a href="#publication">${textNode(615,176,"Discovery repository ↗","studio-copy")}</a>
      <a href="#handoff">${textNode(354,194,"Approved brief → Product Design ↺ prototype feedback","studio-footer")}</a></g>`;
  }
  if (i === 1) {
    return `<g class="process design-studio" style="--phase:${color}">
      <rect class="process-frame" x="871" y="44" width="781" height="158" rx="10"/>
      <image href="logos/robot-design.png" x="875" y="48" width="300" height="150" aria-label="Design agent placing a component into a page layout"/>
      ${textNode(1194,68,"PRODUCT EXPERIENCE","studio-kicker")}
      ${textNode(1194,99,"Product design","workshop-title")}
      ${textNode(1194,122,"How should a returning applicant pick up their draft?","studio-copy")}
      ${textNode(1194,142,"Build the experience with the design agent ↗","workshop-entry")}
      <path d="M1194 154h435" stroke="#e1b996"/>
      ${textNode(1194,176,"Design system  ·  Components  ·  Workflow  ·  Page layout","studio-copy")}
      ${textNode(1194,194,"Discovery brief → interactive prototype → design review","studio-footer")}
    </g>`;
  }
  if (i === 2) {
    return `<g class="process" style="--phase:${color}">
      <rect class="process-frame" x="${x}" y="${y}" width="${w}" height="303" rx="10"/>
      <image href="logos/robot-architecture.png" x="1368" y="192" width="278" height="124" preserveAspectRatio="xMidYMid slice" aria-label="Architecture agent traces a service, data model, database and event"/>
      ${textNode(1377,336,"03 / ARCHITECT AGENT","mono step-count")}
      ${textNode(1377,361,title,"workshop-title")}
      ${textNode(1377,384,"Data model · components · cloud","studio-copy")}
      ${textNode(1377,402,"Database · events · delivery contracts","studio-copy")}
      <path d="M1377 421h255" stroke="#e1b996"/>
      ${textNode(1377,446,"Blueprint uses the stack at right →","studio-copy")}
      ${textNode(1377,483,"Inspect the technical blueprint ↗","studio-kicker")}
    </g>`;
  }
  if (i === 3) {
    return `<g class="process" style="--phase:${color}">
      <rect class="process-frame" x="${x}" y="${y}" width="${w}" height="149" rx="10"/>
      <image href="logos/robot-development.png" x="${x+4}" y="${y+4}" width="274" height="141" aria-label="Development agent assembling code changes for verification"/>
      ${textNode(x+294,y+23,"04 / ENGINEERING","studio-kicker")}
      ${textNode(x+294,y+55,title,"workshop-title")}
      ${textNode(x+294,y+78,"Turn the technical design into a tested change.","studio-copy")}
      ${textNode(x+294,y+100,"Inspect the build tasks ↗","workshop-entry")}
      ${textNode(x+294,y+130,"Code + infrastructure → tests → review evidence","studio-footer")}
    </g>`;
  }
  if (i === 4) {
    return `<g class="process" style="--phase:${color}">
      <rect class="process-frame" x="${x}" y="${y}" width="${w}" height="149" rx="10"/>
      <image href="logos/robot-release.png" x="${x+4}" y="${y+4}" width="274" height="141" preserveAspectRatio="xMidYMid meet" aria-label="Release agent opens an acceptance gate to the customer interface"/>
      ${textNode(x+294,y+24,"05 / FINAL DELIVERY","studio-kicker")}
      ${textNode(x+294,y+53,"Environments & release","workshop-title")}
      ${textNode(x+294,y+78,"Acceptance tests → owner sign-off → production","studio-copy")}
      ${textNode(x+294,y+103,"Try the customer experience ↗","workshop-entry")}
      ${textNode(x+294,y+130,"Interface → request → event → observation","studio-footer")}
    </g>`;
  }

}

const defs = `<defs>
  <marker id="exchange-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#60a5fa"/></marker>
  <pattern id="map-grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#7893aa" opacity=".3"/></pattern>
  <radialGradient id="hub-fill"><stop stop-color="#3b82f6"/><stop offset="1" stop-color="#1d4ed8"/></radialGradient>
  <filter id="light" x="-250%" y="-250%" width="600%" height="600%"><feGaussianBlur stdDeviation="2.1" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <marker id="delivery-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 L7 4 L1 7" fill="none" stroke="#60a5fa" stroke-width="1.2"/></marker>
  <marker id="knowledge-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 L7 4 L1 7" fill="none" stroke="#93c5fd" stroke-width="1.2"/></marker>
</defs>`;

const typeLabels = {
  registry:["SDLC","registry"], domain:["Software","domain"], "platform-model":["Platform","model"], repo:["Repository","graph"],
  evidence:["Source","evidence"], requirement:["Requirement"], design:["Design","flow"],
  decision:["Architecture","decision"], change:["Change","+ test"], release:["Release"],
  metric:["Production","signal"], discovery:["Discovery","run"], product:["Product"],
  variant:["Sellable variant"], offer:["Offer"]
};
const typeNodes = [...artifacts,...entities].filter(node => node.id !== "ontology");

function typeMarkup({id,x,y,title,description}) {
  const lines = typeLabels[id];
  return `<g class="artifact model-type" data-artifact="${id}" tabindex="0" role="button" aria-pressed="false" aria-label="Inspect ${title}">
    <title>${description}</title><rect x="${x-54}" y="${y-23}" width="108" height="46" rx="7"/>
    ${lines.map((line,i) => textNode(x,y+5+(i-(lines.length-1)/2)*16,line,"type-label","middle")).join("")}
  </g>`;
}

// The merchant supplies the option dimension. Core factory types are shared across products.
const catalog = {
  product: {id:"P-100", name:"Product A"},
  variants: [
    {sku:"SKU-01", value:"Standard", offer:{id:"OFF-01", price:24, available:true}},
    {sku:"SKU-02", value:"Extended", offer:{id:"OFF-02", price:32, available:false}}
  ]
};
const exampleRecords = [
  {id:"catalog-product",type:"product",x:410,title:"Product A · P-100",description:"P-100 is a catalog record. Its two variants have distinct SKUs, option values and offers."},
  {id:"catalog-variant",type:"variant",x:680,title:"SKU-01 · Standard",description:"SKU-01 identifies the Standard variant of P-100. The storefront uses its linked offer to show price and availability."},
  {id:"catalog-offer",type:"offer",x:950,title:"OFF-01 · USD 24",description:"OFF-01 prices SKU-01 at USD 24 and marks it available. Prices and availability belong to offers, so they can change independently of the type definition."}
];

const hub = `<g class="ontology-center">
  <a href="#knowledge-graph" class="hub" aria-label="Explore the Darkfield Engineering core ontology">
    <ellipse cx="680" cy="464" rx="108" ry="35" fill="url(#hub-fill)"/>
    ${textNode(680,455,"DARKFIELD","root-overline","middle")}
    ${textNode(680,480,"Ontology","root-name","middle")}
  </a></g>`;

// Place example integrations beside the stage that consumes their output.
function integrationRail(x, y, width, label, tools) {
  return `<g class="integration-rail" transform="translate(${x} ${y})" role="group" aria-label="${label}">
    <rect width="${width}" height="80" rx="8"/>
    ${textNode(16,21,label,"integration-label")}
    ${tools.map(([name, purpose], index) => {
      const left = 16 + index * width / tools.length;
      const top = 46;
      return textNode(left,top,name,"integration-name") + textNode(left,top+20,purpose,"integration-purpose");
    }).join("")}
  </g>`;
}

// Compact vector marks keep the stack legible when the reference is opened offline.
const stackGroups = [
  ["INFRASTRUCTURE", [
    ["Terraform","Infrastructure as code","#7251ad",'<path d="M2 1v8l7 4V5zm9 5v8l7 4v-8zm9 4v8l7-4V6zm-9 6v8l7 4v-8z"/>'],
    ["AWS","Cloud services","#ad6016",'<path d="M5 18a5 5 0 0 1 0-10 8 8 0 0 1 15-1 6 6 0 0 1 1 12H5z"/><path d="M4 23q10 6 21-1" fill="none" stroke="currentColor" stroke-width="2"/>'],
    ["Kubernetes","Container orchestration","#3665af",'<path d="m14 1 10 5 3 11-7 9H8l-7-9L4 6z"/><g fill="none" stroke="white" stroke-width="1.6"><circle cx="14" cy="14" r="6"/><path d="M14 4v20M5 9l18 10M5 19 23 9"/></g>'],
    ["NVIDIA OpenShell","Agent sandbox runtime","#52792b",'<path d="m14 2 10 4v8c0 6-6 10-10 12C9 24 4 20 4 14V6z"/><path d="m8 10 4 4-4 4m6 0h6" fill="none" stroke="white" stroke-width="2"/>']
  ]],
  ["SERVICES & APIS", [
    ["Rust","Service implementation","#af7c50",'<circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="4 1"/><text x="14" y="20" text-anchor="middle" font-family="serif" font-size="18" font-weight="bold">R</text>'],
    ["HTTPX","HTTP client","#406084",'<path d="M2 9h23l-6-5m6 15H2l6 5" fill="none" stroke="currentColor" stroke-width="3"/>'],
    ["OpenAPI","HTTP API contracts","#4e773b",'<path d="M10 4H7v7l-4 3 4 3v7h3m8-20h3v7l4 3-4 3v7h-3" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="14" cy="14" r="2"/>']
  ]],
  ["ANALYTICS", [
    ["ClickHouse","Analytical database","#96731b",'<path d="M2 3h4v21H2zm7 0h4v21H9zm7 0h4v21h-4zm7 9h4v4h-4z"/>'],
    ["DuckDB","Embedded analytics","#594e37",'<circle cx="12" cy="14" r="10"/><path d="M20 11h7v6h-7z"/>']
  ]]
];

let stackY = 60;
const stackRows = stackGroups.map(([group, entries]) => {
  let rows = textNode(16,stackY,group,"integration-label");
  stackY += 12;
  for (const [name, role, color, icon] of entries) {
    rows += `<g transform="translate(16 ${stackY})" style="color:${color}" fill="currentColor" aria-hidden="true"><rect width="28" height="28" rx="6" fill="#0f172a"/><g transform="translate(2 2) scale(0.86)">${icon}</g></g>`;
    rows += textNode(56,stackY+12,name,"integration-name") + textNode(56,stackY+29,role,"integration-purpose");
    stackY += 43;
  }
  stackY += 16;
  return rows;
}).join("");

const architectureRail = `<g class="integration-rail" transform="translate(1668 -14)" role="group" aria-label="Technical architecture stack and proposed standards">
  <rect width="210" height="723" rx="8"/>
  ${textNode(16,29,"Architecture stack","integration-name")}
  ${stackRows}
  <g transform="translate(0 43)">
  <path d="M16 480h178" stroke="#3b4f6b"/>
  ${textNode(16,505,"PROPOSED STANDARDS","integration-label")}
  ${textNode(16,535,"JSON Schema","integration-name")}${textNode(16,554,"Record fields and constraints","integration-purpose")}
  ${textNode(16,586,"CloudEvents","integration-name")}${textNode(16,605,"Event identity and source","integration-purpose")}
  ${textNode(16,637,"AsyncAPI","integration-name")}${textNode(16,656,"Channels and messages","integration-purpose")}
  </g>
</g>`;

const integrationRails = [
  integrationRail(30,-152,773,"DISCOVERY  /  EXAMPLE PLUGINS",[
    ["Firecrawl","Search and cite web sources"],
    ["Document connector","Retrieve briefs and interviews"],
    ["Issue tracker","Find recurring user requests"]
  ]),
  integrationRail(871,-152,781,"PRODUCT DESIGN  /  EXAMPLE PLUGINS",[
    ["Figma MCP","Read library tokens and components"],
    ["Storybook","Inspect implemented UI states"],
    ["FigJam via MCP","Bring in reviewed user flows"]
  ]),
  architectureRail,
  `<g class="integration-rail" transform="translate(33 774)" role="group" aria-label="Acceptance testing, deployment and customer domain">
    <rect width="851" height="213" rx="8"/>
    ${textNode(16,22,"ACCEPTANCE & RELEASE","integration-label")}
    ${textNode(444,22,"CUSTOMER DOMAIN","integration-label")}
    <path d="M426 15v64 M16 89h819" stroke="#3b4f6b"/>
    <image href="resources/playwright-logo.svg" x="16" y="31" width="28" height="28" aria-hidden="true"/>
    ${textNode(52,52,"Playwright","integration-name")}
    ${textNode(16,75,"Test journeys in staging","integration-purpose")}
    <g transform="translate(199 37)" fill="none" stroke="#60a5fa" stroke-width="2" aria-hidden="true">
      <circle cx="3" cy="10" r="3"/><path d="M6 10h6V3h8m-8 7v7h8"/><circle cx="23" cy="3" r="3"/><circle cx="23" cy="17" r="3"/>
    </g>
    ${textNode(235,52,"Deployment pipeline","integration-name")}
    ${textNode(199,75,"Promote the approved build","integration-purpose")}
    <g transform="translate(444 35)" fill="none" stroke="#60a5fa" stroke-width="2" aria-hidden="true">
      <path d="M2 1h16l5 5v17H2zM17 1v6h6M6 12h13M6 17h9"/>
    </g>
    ${textNode(476,52,"Domain registrar","integration-name")}
    ${textNode(444,75,"Register and renew the domain","integration-purpose")}
    <g transform="translate(667 46)" fill="none" stroke="#60a5fa" stroke-width="1.8" aria-hidden="true">
      <circle r="11"/><ellipse rx="5" ry="11"/><path d="M-11 0h22"/>
    </g>
    ${textNode(689,52,"DNS","integration-name")}
    ${textNode(655,75,"Resolve the public hostname","integration-purpose")}
    ${textNode(16,118,"After promotion, the release agent runs a smoke test over HTTPS at the customer domain.","integration-purpose")}
    <path d="M16 133h819" stroke="#3b4f6b"/>
    ${textNode(16,156,"RELEASE SECURITY & MONITORING","integration-label")}
    ${textNode(16,178,"Before promotion, verify the image digest and its CVE scan results.","integration-purpose")}
    ${textNode(16,198,"In production, monitor error rates and rescan deployed images as new CVEs appear.","integration-purpose")}
  </g>`,
  `<g class="integration-rail" transform="translate(33 1001)" role="group" aria-label="Production operations and customer communications">
    <rect width="1619" height="102" rx="8"/>
    ${textNode(16,22,"PRODUCTION OPERATIONS","integration-label")}
    ${textNode(16,49,"OpenTelemetry","integration-name")}
    ${textNode(16,70,"Instrument customer requests","integration-purpose")}
    <path d="M230 54h18m-5-5 5 5-5 5 M531 54h18m-5-5 5 5-5 5" fill="none" stroke="#60a5fa" stroke-width="2"/>
    ${textNode(264,49,"Prometheus + Tempo","integration-name")}
    ${textNode(264,70,"Prometheus metrics · Tempo traces","integration-purpose")}
    ${textNode(565,49,"Grafana","integration-name")}
    ${textNode(565,70,"Inspect latency, errors, and request traces","integration-purpose")}
    <path d="M921 14v74" stroke="#3b4f6b"/>
    ${textNode(942,22,"CUSTOMER COMMUNICATIONS","integration-label")}
    ${textNode(942,49,"Twilio","integration-name")}
    ${textNode(942,70,"Text the customer a status update","integration-purpose")}
    ${textNode(1270,49,"SendGrid","integration-name")}
    ${textNode(1270,70,"Email the submission receipt","integration-purpose")}
    ${textNode(942,92,"Triggered by the submission accepted event","studio-footer")}
  </g>`,
  `<g class="integration-rail" transform="translate(936 774)" role="group" aria-label="Development connectors and pull request workflow">
    <rect width="716" height="213" rx="8"/>
    ${textNode(16,22,"SOURCE CONTROL CONNECTORS","integration-label")}
    <g transform="translate(16 33) scale(1.35)" fill="#f8fafc" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></g>
    ${textNode(46,51,"GitHub · GitLab · Bitbucket","integration-name")}
    ${textNode(16,74,"Open a pull or merge request for review.","integration-purpose")}
    <path d="M350 15v64 M16 89h684" stroke="#3b4f6b"/>
    ${textNode(370,22,"BUILD & REVIEW TOOLS","integration-label")}
    ${textNode(370,51,"Cargo · Clippy · rustfmt","integration-name")}
    ${textNode(370,74,"Build and test, lint, and check formatting.","integration-purpose")}
    ${textNode(16,118,"Agent pushes branch → CI posts checks → reviewer requests fixes or approves → merge","integration-purpose")}
    <path d="M16 133h684" stroke="#3b4f6b"/>
    ${textNode(16,156,"SECURITY CHECKS IN CI","integration-label")}
    ${textNode(16,178,"Scan dependencies for known CVEs and check changes for exposed secrets.","integration-purpose")}
    ${textNode(16,198,"Monitor CI failures and attach scan findings to the pull request for review.","integration-purpose")}
  </g>`
].join("");

canvas.insertAdjacentHTML("beforeend", `${defs}
  <rect y="-168" width="1880" height="1289" fill="url(#map-grid)"/>
  ${integrationRails}
  ${textNode(31, -52, "PRODUCT & DELIVERY", "mono lane-title")}
  <g aria-hidden="true">
    <rect x="32" y="122" width="1306" height="473" rx="24" fill="#121820" stroke="#3b82f6"/>
    <rect x="47" y="208" width="1276" height="377" rx="20" fill="#191816" stroke="#dbad84"/>
    <rect x="62" y="292" width="1246" height="283" rx="16" fill="#141312" stroke="#252321"/>
  </g>
  ${textNode(60,157,"Knowledge graph","layer-heading")}
  ${textNode(60,178,"Actual storefront records","layer-note")}
  ${textNode(76,242,"Product ontology","layer-heading")}
  ${textNode(76,262,"Storefront types and rules","layer-note")}
  <g class="record-branches" aria-hidden="true"><path d="M367 122 V113 M1015 122 V113 M1295 365 H1359 M1240 575 V606 M610 575 V606 M130 575 V606"/></g>
  <g class="instance-links"><path d="M476 158 H613 M747 158 H883" marker-end="url(#exchange-arrow)"/>
    ${textNode(546,149,"has variant","edge-label","middle")}${textNode(815,149,"has offer","edge-label","middle")}
  </g>
  ${exampleRecords.map(({id,type,x,title}) => `<g class="instance-links"><path d="M${x} 176 V222"/>
    ${textNode(x+40,201,"instance of","layer-note","middle")}</g>
    <g class="artifact instance-card" role="button" tabindex="0" aria-pressed="false" data-artifact="${id}" data-type="${type}" aria-label="Inspect example record ${title}">
    <rect x="${x-65}" y="141" width="130" height="34" rx="4"/>${textNode(x,163,title,"type-label","middle")}</g>`).join("")}
  <g aria-hidden="true">${handoffs.map(({ d, x, y, label }) => `<path class="handoff-line" d="${d}" marker-end="url(#delivery-arrow)"/>${label ? textNode(x, y, label, "mono flow-name", "middle") : ""}`).join("")}</g>
  <g>${phases.map((phase,i) => i === 0
    ? `<g transform="translate(0 -90)" data-phase-choice="0">${phaseMarkup(phase,i)}</g>`
    : `<a transform="translate(0 ${i < 2 ? -90 : i > 2 ? 86 : 0})" href="#${phase.scene}" data-phase-choice="${i}" aria-label="Explore ${phase.title}">${phaseMarkup(phase,i)}</a>`).join("")}</g>

  <g aria-hidden="true">${edges.map(({ from, to, d, x, y, label }) => `<g class="edge" data-from="${from}" data-to="${to}"><path class="graph-edge" d="${d}" marker-end="url(#knowledge-arrow)"/>${textNode(x, y, label, "edge-label", "middle")}</g>`).join("")}</g>
  ${hub}
  <g aria-label="Ontology types">${typeNodes.map(typeMarkup).join("")}</g>
  <circle class="particle delivery-particle" r="3.8" visibility="hidden" aria-hidden="true"/>
  <circle class="particle edge-particle" r="3.6" visibility="hidden" aria-hidden="true"/>
`);

const graphNodes = [...canvas.querySelectorAll(".artifact")];
const graphEdges = [...canvas.querySelectorAll(".edge")];
let pinned = null;

function highlight(id) {
  const related = new Set(id ? [id] : []);
  for (const instance of exampleRecords) {
    if (instance.id === id || instance.type === id) { related.add(instance.type); related.add(instance.id); }
  }
  for (const edge of graphEdges) {
    const { from, to } = edge.dataset;
    const connected = id === from || id === to;
    if (connected) {
      related.add(from);
      related.add(to);
    }
    edge.classList.toggle("related", connected);
  }
  canvas.classList.toggle("has-spotlight", Boolean(id));
  for (const node of graphNodes) {
    node.classList.toggle("related", related.has(node.dataset.artifact));
    node.setAttribute("aria-pressed", String(node.dataset.artifact === pinned));
  }
}

function inspect(id) {
  pinned = pinned === id ? null : id;
  highlight(pinned);
  const artifact = [...artifacts, ...entities, ...exampleRecords].find(item => item.id === pinned);
  inspectorKey.textContent = artifact?.title ?? defaultInspector[0];
  inspectorCopy.textContent = artifact?.description ?? defaultInspector[1];
}

for (const node of graphNodes) {
  const id = node.dataset.artifact;
  node.addEventListener("pointerenter", () => highlight(id));
  node.addEventListener("pointerleave", () => highlight(pinned));
  node.addEventListener("focus", () => highlight(id));
  node.addEventListener("blur", () => highlight(pinned));
  node.addEventListener("click", () => inspect(id));
  node.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inspect(id);
    } else if (event.key === "Escape" && pinned) {
      event.preventDefault();
      inspect(pinned);
    }
  });
}

const stagesOnCanvas = [...canvas.querySelectorAll(".process")];
const runners = [
  createRunner(".handoff-line", ".delivery-particle", 1220),
  createRunner(".graph-edge", ".edge-particle", 1050)
];

let frame;
let elapsed = 0;
let previousFrame = null;
let displayPhase = -1;
let displayEdge = -1;

function createRunner(pathSelector, dotSelector, duration) {
  return {
    paths: [...canvas.querySelectorAll(pathSelector)].map(path => ({ path, length: path.getTotalLength() })),
    dot: canvas.querySelector(dotSelector), duration
  };
}

function placeRunner({ paths, dot, duration }, time) {
  const segment = Math.floor(time / duration) % paths.length;
  const travel = (time % duration) / duration;
  const step = paths[segment];
  const point = step.path.getPointAtLength(step.length * travel);
  dot.setAttribute("cx", point.x);
  dot.setAttribute("cy", point.y);
  dot.setAttribute("visibility", "visible");
  return segment;
}

function animate(now) {
  if (previousFrame !== null) elapsed += Math.min(now - previousFrame, 40);
  previousFrame = now;
  const phase = placeRunner(runners[0], elapsed);
  const edge = placeRunner(runners[1], elapsed + 240);

  if (phase !== displayPhase) {
    stagesOnCanvas[displayPhase]?.classList.remove("active");
    runners[0].paths[displayPhase]?.path.classList.remove("traveling");
    stagesOnCanvas[phase].classList.add("active");
    runners[0].paths[phase].path.classList.add("traveling");
    displayPhase = phase;
  }
  if (edge !== displayEdge) {
    graphEdges[displayEdge]?.classList.remove("traveling");
    graphEdges[edge].classList.add("traveling");
    displayEdge = edge;
  }
  frame = requestAnimationFrame(animate);
}

function setPlaying(play) {
  cancelAnimationFrame(frame);
  previousFrame = null;
  pauseButton.textContent = play ? "Pause animation" : "Play animation";
  pauseButton.setAttribute("aria-pressed", String(play));
  if (play) frame = requestAnimationFrame(animate);
}

pauseButton.addEventListener("click", () => setPlaying(pauseButton.getAttribute("aria-pressed") !== "true"));
reducedMotion.addEventListener("change", event => setPlaying(!event.matches));
setPlaying(!reducedMotion.matches);

const dimensions = { Configuration:["Standard","Extended"], Size:["Small","Large"], Finish:["Matte","Gloss"] };
const dimensionControl = document.getElementById("catalog-dimension");
const shopChoice = document.getElementById("shop-choice");
function showOffer() {
  const {sku,offer} = catalog.variants[shopChoice.selectedIndex];
  const selectedValue = shopChoice.selectedOptions[0].text;
  const variantRecord = exampleRecords[1];
  variantRecord.title = `${sku} · ${selectedValue}`;
  variantRecord.description = `${sku} belongs to ${catalog.product.id}. Its ${dimensionControl.value.toLowerCase()} is ${selectedValue}. Its offer is ${offer.id}.`;
  const offerRecord = exampleRecords[2];
  offerRecord.title = `${offer.id} · USD ${offer.price}`;
  offerRecord.description = `${offer.id} prices ${sku} at USD ${offer.price}. It is ${offer.available ? "available" : "out of stock"}.`;
  for (const record of [variantRecord,offerRecord]) {
    const card = canvas.querySelector(`[data-artifact="${record.id}"]`);
    card.querySelector("text").textContent = record.title;
    card.setAttribute("aria-label", "Inspect example record " + record.title);
    if (pinned === record.id) {
      inspectorKey.textContent = record.title;
      inspectorCopy.textContent = record.description;
    }
  }
  document.getElementById("shop-offer").textContent = `${sku} · USD ${offer.price} · ${offer.available ? "Available" : "Out of stock"}`;
}
function showCatalog() {
  const attribute = dimensionControl.value;
  const values = dimensions[attribute];
  document.getElementById("shop-label").textContent = attribute;
  shopChoice.replaceChildren(...values.map(value => new Option(value)));
  const rows = catalog.variants.map(({sku,offer}, i) => {
    const row = document.createElement("p");
    row.textContent = `${catalog.product.id} → ${sku} (${attribute}: ${values[i]}) → ${offer.id} · USD ${offer.price}`;
    return row;
  });
  document.getElementById("catalog-rows").replaceChildren(...rows);
  showOffer();
}
dimensionControl.addEventListener("change",showCatalog);
shopChoice.addEventListener("change",showOffer);
showCatalog();
