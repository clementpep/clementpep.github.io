/**
 * Every string rendered on the site lives here.
 *
 * Confidentiality contract — enforced by scripts/check-confidential.mjs:
 * no client or vendor names beyond those already public on the LinkedIn
 * profile, no colleague names, no Azure resource names, no tenant or network
 * identifiers, no vendor quotes, no unpatched security findings. Employer
 * figures appear only as orders of magnitude or as ratios.
 */

export type State = 'shipped' | 'in build' | 'in design';

export interface Work {
  id: string;
  title: string;
  state: State;
  /** The situation before the work started. */
  problem: string;
  /** The call that was made, and why it was the call. */
  decision: string;
  /** What exists now because of it. */
  outcome: string;
  stack: string[];
  /** One line for the card face; the three paragraphs above sit behind "read the story". */
  summary: string;
  /** The figure the card leads with. Taken from the paragraphs, never added here. */
  kpi: { value: string; label: string };
}

export interface TimelineEntry {
  year: string;
  title: string;
  context: string;
  body: string;
  stack: string[];
  accolade?: string;
  /** The headline figure for the entry, lifted from `body`. */
  impact: { value: string; label: string };
}

export interface Note {
  id: string;
  title: string;
  standfirst: string;
  body: string[];
}

export interface Project {
  name: string;
  repo: string;
  blurb: string;
  stack: string[];
}

export interface StackMark {
  /** Basename of the PNG in public/logos/. */
  slug: string;
  label: string;
}

export const meta = {
  name: 'Clément Peponnet',
  role: 'Head of AI',
  company: 'Snetor',
  location: 'Paris, France',
  email: 'clement.peponnet@gmail.com',
  linkedin: 'https://www.linkedin.com/in/clément-peponnet-b26906194',
  github: 'https://github.com/clementpep',
  org: 'https://github.com/snetor',
  description:
    'Head of AI at Snetor. I build the platform layer that turns enterprise AI ambition into systems a group can actually run.',
} as const;

export const hero = {
  eyebrow: 'Head of AI — Snetor',
  headline: ['Most enterprise AI', 'dies between', 'the demo and the run.'],
  standfirst:
    'I work on the part in between: the cloud foundation, the governance, and the products that make an AI initiative something a €2B industrial group can operate on a Tuesday morning.',
  scrollCue: 'Scroll',
  tagline: 'Most enterprise AI dies between the demo and the run. I build the part in between.',
  about:
    'Head of AI at Snetor, a ~€2B polymer trading group. I own the AI strategy and I write the code: cloud foundation, governance, and the products that run on them.',
  /**
   * Headline figures, measured on GitHub and Azure (read-only) on 2026-11-30
   * and rounded down, so they stay true as the platform grows. Counts only:
   * no repository, resource or tenant name ever comes with them.
   */
  figures: [
    { value: '2,200+', label: 'pull requests merged on the Snetor platform since May 2026' },
    { value: '270+', label: 'Azure resources, declared in Terraform and hosted in the EU' },
    { value: '50', label: 'apps and jobs running on one governed runtime' },
    { value: '0', label: 'cloud secrets stored in CI — OIDC and 40 managed identities instead' },
  ],
} as const;

export const positioning = {
  title: 'Position',
  body: [
    'I lead AI and data transformation at Snetor, an international polymer distribution and trading group of roughly €2B in annual revenue. The role reports into group Transformation at executive-committee level and cuts across every function — sales, supply chain, finance, quality, IT.',
    'The work is unusual in one respect: I am accountable for the strategy and I write the code. That combination is deliberate. When the person choosing between building and buying is also the person who will maintain the result, the estimate stops being a slide and starts being a commitment.',
    'Before Snetor I spent four years at Wavestone delivering GenAI and agentic systems for large enterprises — translation platforms, multi-agent procurement workflows, MCP servers, and an internal agentic platform used by six thousand consultants.',
  ],
  facts: [
    { label: 'Reports to', value: 'Group Transformation, ExCom level' },
    { label: 'Scope', value: '9 departments, 3 continents' },
    { label: 'Started', value: 'April 2026' },
    { label: 'Based in', value: 'Paris, France' },
  ],
} as const;

/**
 * The logo strip.
 *
 * Ordered as the platform story reads — cloud, provisioning, delivery,
 * identity, core business data, data platform, stores, gateway, models,
 * product — rather than alphabetically or by vendor.
 *
 * Two constraints on what may appear here. Every mark must correspond to
 * something named in `work` or `timeline` below, so the strip is a summary and
 * not a wish list. And no vendor covered by the NDA rule in
 * scripts/check-confidential.mjs may be listed: the slug reaches the built
 * HTML as a file path, which is exactly what that gate looks for.
 */
export const stack = {
  title: 'Stack',
  standfirst:
    'The platform layer end to end: the cloud it runs on, the systems it reads from, and the models it talks to.',
  marks: [
    { slug: 'azure', label: 'Microsoft Azure' },
    { slug: 'terraform', label: 'Terraform' },
    { slug: 'github-actions', label: 'GitHub Actions' },
    { slug: 'entra-id', label: 'Microsoft Entra ID' },
    { slug: 'sap', label: 'SAP S/4HANA' },
    { slug: 'microsoft_fabric', label: 'Microsoft Fabric' },
    { slug: 'postgresql', label: 'PostgreSQL' },
    { slug: 'redis', label: 'Redis' },
    { slug: 'litellm', label: 'LiteLLM' },
    { slug: 'claude', label: 'Claude' },
    { slug: 'openai', label: 'OpenAI' },
    { slug: 'mistral', label: 'Mistral AI' },
    { slug: 'copilot', label: 'Microsoft Copilot' },
    { slug: 'twenty', label: 'Twenty' },
  ] satisfies StackMark[],
} as const;

export const work: Work[] = [
  {
    id: 'landing-zone',
    title: 'A cloud foundation the group can be audited on',
    state: 'shipped',
    problem:
      'Every AI initiative in the group was a prototype on somebody’s laptop. Nothing could be promoted, nothing could be reviewed, and nothing could be handed to another engineer without a phone call.',
    decision:
      'Build a governed Azure landing zone before building anything on top of it. One hundred percent Terraform, no click-ops. GitHub Actions with OIDC federation so no cloud credential is ever stored. Private networking end to end, managed identity per application, container images pinned by commit rather than by tag.',
    outcome:
      'Four applications now run in production on it. A full re-addressing of the network — the kind of change that normally buys a maintenance window and a rollback plan — shipped as a pull request with no downtime, because the network only exists as code.',
    stack: ['Azure', 'Terraform', 'GitHub Actions', 'OIDC', 'Container Apps', 'PostgreSQL', 'Entra ID'],
    summary:
      'Governed Azure foundation, all Terraform, no stored credentials. Four apps in production on it.',
    kpi: { value: '270+', label: 'Azure resources, all from code' },
  },
  {
    id: 'paved-road',
    title: 'One application is one YAML file',
    state: 'shipped',
    problem:
      'Business users equipped with AI tooling now produce working artefacts faster than any IT function can absorb them. Told to stop, they route around you. Given nothing, they deploy on whatever they can reach.',
    decision:
      'Give them a paved road instead of a policy. A shared runtime, a shared private database, a Terraform module, and a manifest file. Adding an application means writing a YAML file and opening a pull request — no subnet request, no ticket, no architecture review for the ordinary case.',
    outcome:
      'Designed, built, reviewed and applied in a single day against a one-to-two week estimate. Marginal cost of an application on the platform is a couple of euros a month, which removes the last honest argument for shadow deployment.',
    stack: ['Terraform', 'Azure Container Apps', 'GitHub Actions', 'YAML manifests'],
    summary:
      'Adding an application is one manifest and one pull request. Built in a day; a couple of euros a month per app.',
    kpi: { value: '1 day', label: 'to build, against a 1–2 week estimate' },
  },
  {
    id: 'crm',
    title: 'The CRM a €2B group did not have',
    state: 'shipped',
    problem:
      'Around 170 salespeople across three continents ran their pipeline in personal spreadsheets. Customer knowledge left the company whenever a person did.',
    decision:
      'Self-host an open-source CRM on the landing zone rather than buy a seat-priced SaaS. The commercial quotes were defensible on features and indefensible on total cost at this headcount — the break-even against self-hosting sat somewhere around twenty to thirty users, and we were at a hundred and seventy.',
    outcome:
      'Live with sales teams, with Entra SSO, country-level partitioning, and version upgrades that go through the same GitOps pipeline as everything else. All-in cost lands near the price of a coffee per user per month; the avoided spend against commercial SaaS is in the mid-hundreds of thousands of euros a year.',
    stack: ['Twenty', 'Azure Container Apps', 'PostgreSQL', 'Entra ID SSO', 'GitOps'],
    summary:
      'Self-hosted open-source CRM instead of seat-priced SaaS, with SSO and GitOps upgrades.',
    kpi: { value: '170', label: 'salespeople off spreadsheets' },
  },
  {
    id: 'gateway',
    title: 'One governed door to the models',
    state: 'shipped',
    problem:
      'Model access was arriving the way it always does — one API key per team, no cost attribution, no idea which application was spending what, and no way to rotate anything without breaking something.',
    decision:
      'Put a self-hosted LLM gateway in front of everything. Virtual keys per application, per-key budgets and rate limits, provider credentials held once and encrypted, SSO on the console, and usage logged per caller.',
    outcome:
      'Every AI application in the group now speaks to models through one endpoint. Cost per use case is a query rather than an investigation, and swapping a provider is a configuration change instead of a migration.',
    stack: ['LiteLLM', 'Azure Container Apps', 'PostgreSQL', 'Redis', 'Front Door', 'Entra ID'],
    summary:
      'Self-hosted LLM gateway: virtual keys, budgets and usage per caller, one endpoint for every model.',
    kpi: { value: '100% EU', label: 'model inference, every app through one gateway' },
  },
  {
    id: 'pim',
    title: 'A product repository built rather than bought',
    state: 'in build',
    problem:
      'No group product reference existed. Roughly 776,000 article rows in SAP, tens of thousands of technical documents scattered across file shares and document management, and a manufacturer field that turned out to be empty on every single reference — which quietly blocks every downstream product use case.',
    decision:
      'Benchmark six approaches across five vendors on a weighted scorecard, then build. The deciding factor was not licence cost but the integration quotes: with a senior engineer and agentic tooling, the build came in below the integration line alone, and three-year total cost landed materially under the best vendor scenario.',
    outcome:
      'SAP and Fabric feed a medallion pipeline into an operational store. The extraction layer keeps AI-proposed attribute values and human-validated ones structurally separate — provenance, confidence and validator travel with every field — and nothing reaches SAP without passing the data-management gate.',
    stack: ['SAP S/4HANA', 'Microsoft Fabric', 'Azure SQL', 'Python', 'Terraform'],
    summary:
      'Product repository built rather than bought: SAP and Fabric feed a pipeline where AI proposals and human-validated values stay apart.',
    kpi: { value: '776k', label: 'SAP article rows in scope' },
  },
  {
    id: 'agents',
    title: 'Agents placed where the data is actually lost',
    state: 'in build',
    problem:
      'Commercial intelligence from customer visits was being written once, in an email, in whatever language the salesperson thinks in, and then never structured again. Asking 170 people to also fill a form was never going to work.',
    decision:
      'Put the agent at the point of capture rather than the point of reporting. Salespeople keep emailing their visit notes to an address. A scheduled function reads the mailbox through Graph, extracts companies, visits, consumptions and opportunities through the gateway, and writes them into the CRM over its API.',
    outcome:
      'Proven end to end from inbox to CRM record, in any dictation language, with three-layer deduplication — message identity, fuzzy account aliasing, and database uniqueness constraints — so a forwarded thread does not become a duplicate customer.',
    stack: ['Azure Functions', 'Microsoft Graph', 'LiteLLM', 'GraphQL', 'Azure SQL'],
    summary:
      'Salespeople keep emailing their visit notes; an agent turns them into CRM records, in any dictation language.',
    kpi: { value: '0', label: 'forms for salespeople: they just email' },
  },
  {
    id: 'governance',
    title: 'Governance written to be used, not to be cited',
    state: 'shipped',
    problem:
      'The choice presented to most groups is a policy nobody reads or a ban everybody circumvents. Both produce the same outcome: confidential data pasted into a consumer chatbot.',
    decision:
      'Start from data classification rather than from tools. Six data classes, each mapped to what may touch it. Three deployment lanes — disposable artefact, paved road, managed low-code — where the class of data decides the lane, not the preference of the builder. A promotion gate of seven criteria that are verifiable rather than declarative, including a rollback that has actually been tested once.',
    outcome:
      'A group GenAI charter in use, licence access gated on demonstrated usage rather than on request, a published classification grid, and a weekly working rhythm with IT and security instead of an escalation every time something ships.',
    stack: ['Data classification', 'AI charter', 'Deployment lanes', 'Promotion gate'],
    summary:
      'Classification first, tools second: six data classes, three deployment lanes, a seven-criterion promotion gate.',
    kpi: { value: '6', label: 'data classes' },
  },
];

export const metrics = {
  title: 'Evidence',
  standfirst:
    'Numbers below are group-level orders of magnitude, deliberately rounded. Where a figure is a mapped opportunity rather than a realised gain, it says so — the distinction is the whole point of measuring.',
  counters: [
    { value: 52, suffix: '', label: 'audit sessions', detail: '37 interviews and 15 workshops across 9 departments' },
    { value: 41, suffix: '', label: 'use cases prioritised', detail: '20 quick wins, 16 structural, 4 experiments, 1 challenged' },
    { value: 4, suffix: '', label: 'applications in production', detail: 'all on the same governed platform' },
    { value: 0.65, suffix: ' FTE', label: 'to run the portfolio', detail: 'total maintenance load across four applications' },
  ],
  funnel: {
    title: 'Product documentation, from stock to scope',
    caption:
      'Inventorying the document estate was the precondition for the product repository. Two thirds of the stock survived filtering; what remained mapped onto roughly 9,600 distinct SAP references.',
    steps: [
      { label: 'Documents inventoried', value: 57159 },
      { label: 'Retained after filtering', value: 42038 },
      { label: 'Distinct references in scope', value: 9615 },
      { label: 'Attributes extracted on pilot', value: 4351 },
    ],
  },
  matrix: {
    title: 'Use-case portfolio, value against complexity',
    caption:
      'Output of the entry audit: 41 mapped use cases sorted into four quadrants of business value against delivery complexity. Circle area is proportional to the count. Shipping the upper-left quadrant is what bought the credibility to attempt the upper-right one.',
    axes: { x: 'Delivery complexity', y: 'Business value' },
    groups: [
      { name: 'Quick wins', count: 20 },
      { name: 'Structural', count: 16 },
      { name: 'Experiments', count: 4 },
      { name: 'Challenged', count: 1 },
    ],
  },
  tco: {
    title: 'CRM, three-year total cost of ownership',
    caption:
      'Indexed against the self-hosted option at 100. Commercial quotes were obtained at the group’s actual seat count; the range shown covers the vendors evaluated. Self-hosting is not free — it trades licence cost for engineering time, which is why the run cost sits in the figure.',
    series: [
      { name: 'Self-hosted on platform', value: 100 },
      { name: 'Commercial SaaS, low quote', value: 550 },
      { name: 'Commercial SaaS, high quote', value: 910 },
    ],
  },
} as const;

export const timeline: TimelineEntry[] = [
  {
    year: '2025',
    title: 'GenAI platform and LLM gateway for 6,000 consultants',
    context: 'Wavestone — GenAI & Agentic Senior Consultant',
    body: 'Designed and rolled out an internal agentic platform and the central AI proxy behind it, putting models, MCP servers and agents behind enterprise SSO. The same stack processed 2,000+ interviews into an agentic RAG system for the firm’s 2030 strategy exercise.',
    stack: ['LibreChat', 'LiteLLM', 'Azure', 'SSO', 'Agentic RAG'],
    impact: { value: '6,000', label: 'consultants served' },
  },
  {
    year: '2025',
    title: 'Multi-agent validation of 80,000 purchase requisitions a year',
    context: 'Confidential transport manufacturer — 4 months',
    body: 'A twelve-agent workflow on a governed LLM mesh, combining deterministic business rules with generative steps and a per-agent confidence score. Processing time fell by roughly 98%, and the programme became the group’s reference initiative in agentic AI.',
    stack: ['Dataiku LLM Mesh', 'Multi-agent', 'Python'],
    impact: { value: '−98%', label: 'processing time' },
    accolade: 'Board-level showcase initiative',
  },
  {
    year: '2025',
    title: 'Second prize, Hugging Face × Gradio agents hackathon',
    context: 'Open competition — 600+ projects',
    body: 'A multi-agent system for continuous climate risk analysis, built on open environmental data and orchestrated across specialised agents. Placed second in the AI Agents category against more than six hundred international entries.',
    stack: ['SmolAgents', 'LiteLLM', 'Gradio', 'FastMCP'],
    impact: { value: '2nd', label: 'of 600+ projects' },
    accolade: '2nd of 600+',
  },
  {
    year: '2025',
    title: 'Three production MCP servers',
    context: 'Confidential transport manufacturer — 4 months',
    body: 'Tech lead on three Model Context Protocol servers, built with FastMCP and deployed on Kubernetes: governed web search, Microsoft 365 read and write with automated report generation, and a sandboxed Python interpreter.',
    stack: ['FastMCP', 'Azure AKS', 'Microsoft Graph', 'Docker'],
    impact: { value: '3', label: 'MCP servers in production' },
  },
  {
    year: '2025',
    title: 'Slide generation from natural language, as an MCP product',
    context: 'Wavestone — 4 months',
    body: 'Tech lead of five consultants on an internal product that generates formatted decks — proposals, CVs, references — from a prompt, exposed as a streamable MCP server. Industrialised on Azure with CI/CD and MCP-specific security scanning.',
    stack: ['MCP', 'Docker', 'Azure ACR', 'App Service', 'MCP Shield'],
    impact: { value: '5', label: 'consultants led' },
  },
  {
    year: '2024',
    title: 'Secure GenAI document translation, MVP to production',
    context: 'Wavestone — 13 months',
    body: 'Led five developers on a document translator that preserves style and formatting, on an architecture that keeps the model swappable. Presented to the executive committee and deployed for a major luxury group.',
    stack: ['Azure AI Foundry', 'Mistral Large', 'React', 'Flask', 'Docker'],
    impact: { value: '13 mo', label: 'from MVP to production' },
  },
];

export const notes: Note[] = [
  {
    id: 'make-or-buy',
    title: 'Make or buy, recalculated',
    standfirst:
      'Agentic tooling moved the build/buy line. It did not remove the obligations that come with building.',
    body: [
      'The classic argument for buying was never really about licence cost. It was about integration: the vendor quote for making the thing fit your landscape, and the years of maintenance behind it. That quote is what made building look reckless.',
      'That number has moved. On a recent product platform decision I benchmarked six approaches across five vendors, and the build came in below the integration line alone — not below the total, below the integration. A senior engineer with agentic tooling now produces in weeks what used to be scoped in quarters. Three-year total cost landed materially under the best vendor scenario, and that was with the internal engineering time costed honestly rather than treated as free.',
      'The trap is to stop the reasoning there. Buying transfers obligations you keep when you build: somebody has to be on call, the rollback has to have been tested rather than documented, there has to be a second person who understands the system, and there has to be a runbook that a stranger can follow at midnight. I made those explicit as a promotion gate — seven criteria, each verifiable — precisely because building is now easy enough that the discipline has to be written down separately.',
      'The honest version of the argument is not "AI makes building cheap". It is "AI moves the cost from construction to ownership". If you are not equipped to own it, the vendor quote is still the right answer.',
    ],
  },
  {
    id: 'paved-road',
    title: 'One application is one YAML file',
    standfirst:
      'Power users now ship faster than governance can review. The only workable answer is a road, not a rule.',
    body: [
      'Give a competent business analyst a modern AI assistant and they will produce a working internal tool in an afternoon. This is genuinely good. It is also, from a security posture, a new class of problem: the artefact is real, it holds real data, and it lives somewhere nobody chose.',
      'Bans do not survive contact with this. Neither does a review board, because the review board becomes the bottleneck that justifies going around it. What works is making the governed path the path of least resistance.',
      'So the platform offers three lanes and a single sorting rule. A disposable artefact — a self-contained page, a notebook, a personal tool — needs no ceremony and costs nothing. Anything holding confidential business data, touching the ERP or the data platform, or embedding AI, goes on the paved road: a shared runtime, a private database, SSO, infrastructure as code. Managed low-code covers simple forms and workflows with no integration. The class of the data decides the lane. Not the preference of the builder, and not the seniority of whoever is asking.',
      'The paved road has to actually be paved for this to hold. Adding an application means writing a manifest file and opening a pull request: no subnet, no ticket, no architecture review for the ordinary case. It was designed, built and applied in a day, and the marginal application costs a couple of euros a month. At that price, deploying outside the platform is no longer a shortcut — it is just extra work.',
    ],
  },
  {
    id: 'governance',
    title: 'Governance that does not stall the business',
    standfirst:
      'Classification first, tools second. Most AI policies invert this and become unenforceable on contact.',
    body: [
      'Most AI charters read as a list of forbidden tools. They age badly, because the tool list changes monthly, and they fail in the moment that matters — someone with a deadline, a confidential document, and a chatbot in front of them.',
      'Classification survives that moment. Six classes of data, each mapped to what may touch it: public and anonymised material can go anywhere, light internal material needs an enterprise agreement, confidential business data needs an enterprise agreement and anonymisation, and sensitive data goes to no AI tool at all. That grid fits on one page and answers the question the person is actually asking.',
      'The second thing that worked was gating licences on demonstrated use rather than on request. Three prerequisites for a paid seat: two months of active use on free tooling, the charter read and accepted, and a specific blocker the free tier cannot clear. This inverts the usual dynamic. Instead of licences being a status symbol distributed by seniority, they go to people who have already proven the use case — and the request itself becomes evidence for the roadmap.',
      'None of this is restrictive in effect. It is what allows an engineering team to say yes quickly, because the risk question was answered structurally rather than case by case.',
    ],
  },
];

export const projects: Project[] = [
  {
    name: 'sentinelone-hf-hackathon',
    repo: 'https://github.com/clementpep/sentinelone-hf-hackathon',
    blurb:
      'Multi-agent climate risk platform built for the Hugging Face agents hackathon. Monitors open environmental data, assesses risk continuously, and returns actionable recommendations. Placed second among 600+ projects.',
    stack: ['SmolAgents', 'Gradio', 'LiteLLM'],
  },
  {
    name: 'litellm',
    repo: 'https://github.com/clementpep/litellm',
    blurb:
      'Dockerised LLM proxy with PostgreSQL for key management, per-key budgets and rate limits, encrypted provider credentials, and temporary token issuance. The pattern behind the gateway now running in production.',
    stack: ['Docker', 'PostgreSQL', 'LiteLLM'],
  },
  {
    name: 'yeu-bar-fishing',
    repo: 'https://github.com/clementpep/yeu-bar-fishing',
    blurb:
      'A fishing companion for sea bass anglers on Île d’Yeu: tides, weather, spots and condition-aware recommendations. Built because the alternative was five browser tabs and a guess.',
    stack: ['TypeScript', 'Weather APIs', 'PWA'],
  },
  {
    name: 'amap-app',
    repo: 'https://github.com/clementpep/amap-app',
    blurb:
      'Flutter mobile application for managing produce baskets in a community-supported agriculture scheme. Small, real, and used by people who are not developers.',
    stack: ['Flutter', 'Dart'],
  },
];

export const credentials = {
  title: 'Credentials',
  certifications: [
    { name: 'Azure AI Engineer Associate', issuer: 'Microsoft', year: '2024' },
    { name: 'GenAI Practitioner', issuer: 'Dataiku', year: '2024' },
    { name: 'Model Context Protocol', issuer: 'Hugging Face', year: '2025' },
  ],
  education: [
    { school: 'Arts et Métiers ParisTech', degree: 'Engineering degree', year: '2019', detail: 'Silver medal, ranked 38 of 120' },
    { school: 'ÉTS Montréal', degree: 'Data science specialisation', year: '2021', detail: 'Machine learning and deep learning' },
  ],
} as const;

export const contact = {
  title: 'Contact',
  body: 'Open to conversations about enterprise AI platforms, agentic systems in production, and the governance that keeps them alive. Fastest route is LinkedIn or email.',
  cvHint: 'The CV is this page — press print for a formatted version that stays in sync with it.',
} as const;
