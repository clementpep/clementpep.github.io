// Only this selection of work and the named hackathon may be presented.
// content.ts remains the underlying record. No per-project figures here.
export interface Brief {
  key: string;
  title: string;
  result: string;
  detail: string;
  alt: string;
}

export const platform: Brief[] = [
  {
    key: 'landing-zone',
    title: 'Azure infrastructure',
    result: 'We renumbered the network without taking apps offline.',
    detail:
      'I defined the infrastructure in Terraform. The team reviewed the network change in a pull request before applying it.',
    alt: 'GitHub Actions and Terraform provision the Azure platform for production apps.',
  },
  {
    key: 'paved-road',
    title: 'App deployment',
    result:
      'Teams can deploy an app by submitting a short configuration file for review.',
    detail:
      'I built a shared environment that handles identity, networking and storage for each new app.',
    alt: 'An app manifest goes through pull request review and Terraform to Azure Container Apps.',
  },
  {
    key: 'crm',
    title: 'Sales CRM',
    result: 'The CRM runs on Azure with separate access for each country.',
    detail:
      'I set up single sign-on and automated upgrades. The sales rollout is on hold.',
    alt: 'Microsoft Entra ID controls access to Twenty. PostgreSQL stores the CRM records.',
  },
  {
    key: 'gateway',
    title: 'AI gateway',
    result: 'Teams can see and cap AI costs for each application.',
    detail:
      'I routed model requests through a shared gateway. Teams can now switch providers by changing a setting.',
    alt: 'Applications share a LiteLLM gateway with separate budgets and access to models in the EU.',
  },
  {
    key: 'pim',
    title: 'Product data',
    result: 'Reviewers approve AI suggestions before any change reaches SAP.',
    detail:
      'I kept suggestions separate from verified values. Reviewers can trace each field back to its source.',
    alt: 'SAP and Microsoft Fabric feed the product store. Human review separates proposed fields from approved values.',
  },
  {
    key: 'agents',
    title: 'Visit reports',
    result:
      'In testing, an agent turned multilingual visit emails into CRM records.',
    detail:
      'Salespeople keep writing their usual emails. The agent checks for duplicate messages and variations in customer names.',
    alt: 'An Azure function reads an email, identifies the visit and opportunity, then writes a deduplicated record to Twenty.',
  },
  {
    key: 'governance',
    title: 'AI governance',
    result:
      'Teams use data sensitivity to decide where they can deploy each tool.',
    detail:
      'I wrote the group’s AI charter with release checks that include a tested rollback plan.',
    alt: 'Data classification guides deployment choices and release checks.',
  },
];

export const deliveries: Brief[] = [
  {
    key: 'consultants',
    title: 'Enterprise AI platform',
    result:
      'A single sign-in gives consultants access to models, tools and agents.',
    detail:
      'I designed and launched the platform. Wavestone also used it to analyse interviews for its strategy review.',
    alt: 'A shared sign-in connects consultants to models, agents and MCP tools through LiteLLM.',
  },
  {
    key: 'procurement',
    title: 'Purchase reviews',
    result:
      'Automated checks cut the time a manufacturer spent reviewing purchase requests.',
    detail:
      'We combined business rules with confidence scores from specialised agents. The group chose the project as a reference for other teams.',
    alt: 'Dataiku combines business rules and agent confidence scores to review purchase requests.',
  },
  {
    key: 'mcp',
    title: 'Enterprise tools',
    result:
      'Teams can search the web, generate reports and run Python in isolation.',
    detail:
      'I led delivery of the production services on Kubernetes, including integration with Microsoft 365.',
    alt: 'Kubernetes hosts web search, report generation and a Python sandbox.',
  },
  {
    key: 'slides',
    title: 'Slide generation',
    result:
      'Consultants can generate a formatted proposal, CV or reference deck from a prompt.',
    detail:
      'I led the team that shipped the generator on Azure with automated security checks.',
    alt: 'A prompt becomes a formatted title slide, a detailed page and a reference slide. Illustrative layouts.',
  },
  {
    key: 'translation',
    title: 'Document translation',
    result:
      'A luxury group rolled out a translator that preserves document layouts.',
    detail:
      'I led the development team from prototype to production. Separating layout from translation lets the team change models.',
    alt: 'Illustrative source and translated pages retain the same heading, image and paragraph layout.',
  },
];

// The facets are views of one submission, never independent projects.
export const hackathon = [
  {
    key: 'sentinel',
    title: 'SentinelOne',
    result:
      'Our climate risk assistant took second place in the AI Agents category.',
    alt: 'SentinelOne’s Gradio interface with Lorient selected and optional household risk factors.',
    caption: 'Local demo',
    stack: ['Hugging Face', 'Gradio'],
    path: '',
  },
  {
    key: 'query',
    title: 'Ask about a risk',
    result: 'People can ask about local hazards in their own words.',
    alt: 'The interface shows a built-in example question about wildfire risk. No analysis was run.',
    caption: 'SentinelOne · Query',
    stack: ['Gradio', 'Python'],
    path: '/blob/f3dfa8aafa9f77f0a747d473f0f6278347045c1e/ui/ui.py',
  },
  {
    key: 'hackathon',
    title: 'Local precautions',
    result:
      'Specialised agents turn public environmental data into advice for each location.',
    alt: 'Public environmental signals flow through specialised agents to local risk recommendations.',
    caption: 'SentinelOne · Diagram',
    stack: ['SmolAgents', 'LiteLLM'],
    path: '#readme',
  },
] as const;

export const perspectives = [
  {
    title: 'Build or buy?',
    lead: 'Our estimate for building the product catalogue came in below vendor integration costs alone.',
    body: 'I compared engineering time, support and maintenance across the options.',
  },
  {
    title: 'Where should AI fit?',
    lead: 'Salespeople already described visits in emails. We used those notes to populate the CRM.',
    body: 'We tested the workflow in multiple languages so teams could keep writing as usual.',
  },
  {
    title: 'When to fund an AI licence',
    lead: 'Teams qualify by showing where a free tool falls short on a recurring task.',
    body: 'Those requests also help us decide what to build next.',
  },
] as const;
