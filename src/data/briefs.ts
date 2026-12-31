// Public trilingual catalogue. The board papers are never included in the build.
export type Lang = 'en' | 'es' | 'fr';
export type Brief = {
  key: string;
  title: string;
  result: string;
  detail: string;
  alt: string;
  stack: string[];
};
type Copy = [title: string, result: string, detail: string, alt: string];
function entry(key: string, stack: string[], en: Copy, es: Copy, fr: Copy) {
  function local([title, result, detail, alt]: Copy): Brief {
    return { key, stack, title, result, detail, alt };
  }
  return { en: local(en), es: local(es), fr: local(fr) };
}

const snetor = [
  entry(
    'ai-hub',
    ['Claude Enterprise', 'AI Hub'],
    [
      'Snetor AI Hub',
      'I lead AI adoption and governance across Snetor through this portal.',
      'Teams request licences, take courses, propose projects and check which data each tool may handle.',
      'The AI Hub connects staff to training, ideas, licences and governance.',
    ],
    [
      'Snetor AI Hub',
      'Desde este portal dirijo la implantación y la gobernanza de la IA en Snetor.',
      'Los equipos solicitan licencias, se forman, proponen proyectos y consultan qué datos pueden usar con cada herramienta.',
      'El Hub reúne formación, propuestas, licencias y normas de uso.',
    ],
    [
      'Snetor AI Hub',
      'Je pilote le déploiement et la gouvernance de l’IA chez Snetor depuis ce portail.',
      'Les équipes s’y forment, demandent une licence, proposent des projets et vérifient quelles données utiliser avec chaque outil.',
      'Le Hub réunit les formations, les demandes de licence, les propositions de projets et les règles d’usage.',
    ],
  ),
  entry(
    'pim',
    ['Claude Enterprise', 'MCP', 'Azure SQL'],
    [
      'Edit a product record',
      'I built a custom MCP server to connect Claude to Snetor’s product catalogue.',
      'Teams read and update product records in the PIM directly from Claude Enterprise.',
      'Claude Enterprise reads and writes product records through a custom MCP server.',
    ],
    [
      'Corregir una ficha de producto',
      'Desarrollé un servidor MCP a medida para conectar Claude con el catálogo de Snetor.',
      'Los equipos consultan y modifican fichas del PIM desde Claude Enterprise.',
      'Claude Enterprise lee y escribe fichas del PIM mediante un servidor MCP propio.',
    ],
    [
      'Corriger une fiche produit',
      'J’ai développé le serveur MCP qui relie Claude au catalogue de Snetor.',
      'Depuis Claude Enterprise, les équipes consultent et modifient directement les fiches du PIM.',
      'Claude Enterprise lit et met à jour les fiches du PIM via un serveur MCP sur mesure.',
    ],
  ),
  entry(
    'pim-agents',
    ['PIM', 'GitHub Actions', 'Azure'],
    [
      'Fix a catalogue bug',
      'A team reports a bug. Agents write and deploy the fix on their own.',
      'The agents also implement feature requests for the catalogue. GitHub Actions deploys the changes to Azure.',
      'A bug report or suggestion starts an autonomous cycle of development and deployment.',
    ],
    [
      'Corregir un fallo del PIM',
      'Un equipo comunica un fallo. Los agentes programan y despliegan la corrección por su cuenta.',
      'Los agentes también implementan las mejoras que proponen los usuarios del catálogo. GitHub Actions despliega los cambios en Azure.',
      'Un aviso de error o una propuesta inicia el desarrollo y despliegue autónomos.',
    ],
    [
      'Corriger un bug du PIM',
      'Une équipe signale un bug. Les agents codent et déploient le correctif en autonomie.',
      'Les agents traitent aussi les suggestions d’amélioration du catalogue. GitHub Actions déploie les changements sur Azure.',
      'Un signalement ou une suggestion déclenche le développement et le déploiement autonomes de la mise à jour.',
    ],
  ),
  entry(
    'freight',
    [],
    [
      'Finance, logistics and freight',
      'I lead the finance dashboard project and mentor the logistics team’s AI Champions.',
      'Finance checks supplier invoices and reconciles payments. Logistics tracks orders. The transport team compares weekly freight rates by port.',
      'An illustration of ocean freight rates compared by port and week. No commercial data is shown.',
    ],
    [
      'Finanzas, logística y fletes',
      'Dirijo el proyecto de finanzas y asesoro a los AI Champions de logística.',
      'Finanzas verifica facturas y concilia cobros. Logística sigue los pedidos. El equipo de transporte compara semanalmente los fletes por puerto.',
      'Comparación ilustrativa del flete por puerto y semana, sin datos comerciales.',
    ],
    [
      'Les cockpits métier',
      'Je pilote le cockpit Finance et j’accompagne les AI Champions de la logistique.',
      'Le cockpit Finance couvre les factures et les encaissements. Le cockpit logistique suit les commandes. L’équipe transport compare les tarifs de fret par port chaque semaine.',
      'Exemple de comparaison des tarifs de fret par port et par semaine, avec des données fictives.',
    ],
  ),
];

const azure = [
  entry(
    'landing-zone',
    ['Azure', 'Terraform', 'GitHub Actions'],
    [
      'The Azure landing zone',
      'I built the Azure foundation for business teams developing applications with Claude Code.',
      'I defined the private network, storage and identities in Terraform. GitHub Actions applies the changes after review.',
      'GitHub Actions runs Terraform to provision the Azure landing zone and host business applications.',
    ],
    [
      'La landing zone de Azure',
      'Creé la infraestructura de Azure para que los equipos desarrollen aplicaciones con Claude Code.',
      'Definí la red privada, el almacenamiento y las identidades con Terraform. GitHub Actions aplica los cambios tras la revisión.',
      'GitHub Actions ejecuta Terraform para crear la landing zone de Azure que aloja las aplicaciones.',
    ],
    [
      'La landing zone Azure',
      'J’ai construit le socle Azure des applications que les métiers développent avec Claude Code.',
      'J’ai défini le réseau privé, le stockage et les identités dans Terraform. GitHub Actions applique les changements après revue.',
      'GitHub Actions exécute Terraform pour créer la landing zone Azure qui héberge les applications métier.',
    ],
  ),
  entry(
    'ci-cd',
    ['GitHub Actions', 'OIDC', 'Azure Container Apps'],
    [
      'GitHub and CI/CD',
      'I set up the GitHub organisation and automated the checks that precede deployment.',
      'GitHub Actions runs security checks and tests both the backend and frontend before deploying to Azure.',
      'Changes go through security checks, backend tests and frontend tests before deployment to Azure.',
    ],
    [
      'GitHub y CI/CD',
      'Configuré la organización de GitHub y automaticé las comprobaciones previas al despliegue.',
      'GitHub Actions ejecuta controles de seguridad y pruebas de backend y frontend antes de desplegar en Azure.',
      'Los cambios pasan por controles de seguridad y pruebas de backend y frontend antes de llegar a Azure.',
    ],
    [
      'GitHub et la CI/CD',
      'J’ai structuré l’organisation GitHub et automatisé les contrôles avant déploiement.',
      'GitHub Actions lance les contrôles de sécurité et les tests backend et frontend avant de déployer sur Azure.',
      'Les changements passent par les contrôles de sécurité et les tests backend et frontend avant le déploiement sur Azure.',
    ],
  ),
  entry(
    'claude-code',
    ['Claude Code', 'GitHub Actions', 'Azure'],
    [
      'Building with Claude Code',
      'I set up development environments for business teams.',
      'Teams use Claude Code to build entire applications, from the interface to the backend. GitHub Actions tests and deploys their changes.',
      'Business teams use Claude Code for frontend and backend development, then deploy through GitHub Actions.',
    ],
    [
      'Desarrollar con Claude Code',
      'Preparé entornos de desarrollo para los equipos de negocio.',
      'Los equipos crean aplicaciones completas con Claude Code, desde la interfaz hasta el backend. GitHub Actions prueba y despliega los cambios.',
      'Los equipos usan Claude Code para desarrollar el frontend y el backend, y GitHub Actions para desplegar.',
    ],
    [
      'Développer avec Claude Code',
      'J’ai préparé des environnements de développement pour les équipes métier.',
      'Avec Claude Code, les équipes créent leurs applications de bout en bout, de l’interface au backend. GitHub Actions teste et déploie les changements.',
      'Les équipes métier développent l’interface et le backend avec Claude Code et déploient via GitHub Actions.',
    ],
  ),
];

const wavestone = [
  entry(
    'procurement',
    ['Dataiku', 'Python'],
    [
      'Per purchase request',
      '80 FTEs worldwide before automation.',
      'We built a multi-agent system that combines purchasing rules with a confidence score from each agent.',
      'Dataiku combines business rules and agent confidence scores to review purchases.',
    ],
    [
      'Por solicitud de compra',
      '80 ETC en todo el mundo antes de la IA.',
      'Nuestro sistema multiagente combina las reglas de compra con el nivel de confianza de cada agente.',
      'Dataiku combina reglas de negocio e indicadores de confianza para revisar compras.',
    ],
    [
      'Par demande d’achat',
      '80 ETP dans le monde avant l’IA.',
      'Notre système multi-agents croise les règles d’achat avec le niveau de confiance de chaque agent.',
      'Dataiku croise les règles métier et les scores de confiance des agents pour contrôler les achats.',
    ],
  ),
  entry(
    'consultants',
    ['LibreChat', 'LiteLLM', 'Azure'],
    [
      'The consultants’ AI platform',
      'Wavestone used our platform to analyse interviews for its strategy review.',
      'I designed the gateway that gives consultants access to models, agents and MCP tools with a single sign-in.',
      'A shared sign-in connects consultants to models, agents and MCP tools through LiteLLM.',
    ],
    [
      'La plataforma de los consultores',
      'Wavestone analizó en nuestra plataforma las entrevistas de su revisión estratégica.',
      'Diseñé la pasarela que da acceso a modelos, agentes y herramientas MCP con una sola cuenta.',
      'Una cuenta da acceso a modelos, agentes y herramientas MCP mediante LiteLLM.',
    ],
    [
      'La plateforme des consultants',
      'Wavestone a analysé les entretiens de sa revue stratégique sur notre plateforme.',
      'J’ai conçu la passerelle qui donne accès aux modèles, aux agents et aux outils MCP avec une seule connexion.',
      'Après authentification, les consultants accèdent aux modèles, aux agents et aux outils MCP via LiteLLM.',
    ],
  ),
  entry(
    'mcp',
    ['FastMCP', 'AKS', 'Docker'],
    [
      'Reports and Python scripts',
      'Teams automate reports and run Python scripts in an isolated environment.',
      'I led the Kubernetes deployment and connected the MCP servers to Microsoft 365.',
      'Kubernetes hosts web search, report generation and a Python sandbox.',
    ],
    [
      'Informes y scripts de Python',
      'Los equipos automatizan informes y ejecutan scripts de Python en un entorno aislado.',
      'Dirigí el despliegue en Kubernetes y conecté los servidores MCP a Microsoft 365.',
      'Kubernetes aloja búsquedas web, generación de informes y un entorno aislado para Python.',
    ],
    [
      'Rapports et scripts Python',
      'Les équipes automatisent leurs rapports et exécutent leurs scripts Python dans un environnement isolé.',
      'J’ai piloté le déploiement sur Kubernetes et relié les serveurs MCP à Microsoft 365.',
      'Kubernetes héberge la recherche web, la génération de rapports et un environnement Python isolé.',
    ],
  ),
  entry(
    'slides',
    ['MCP', 'Docker', 'Azure'],
    [
      'Proposals in the firm’s style',
      'Consultants describe the proposal. Our tool lays out the slides, CVs and references.',
      'I led the team that built the MCP server and deployed it on Azure.',
      'A prompt becomes a title slide, a detailed page and a reference slide. Sample layouts.',
    ],
    [
      'Ofertas con el diseño de la firma',
      'Los consultores describen la oferta. La herramienta maqueta la presentación, los currículos y las referencias.',
      'Dirigí el equipo que desarrolló el servidor MCP y lo desplegó en Azure.',
      'Una instrucción genera una portada, una página de detalle y otra de referencias. Ejemplo ilustrativo.',
    ],
    [
      'Les offres au format du cabinet',
      'Les consultants décrivent leur offre. L’outil met en page CV, références et proposition commerciale.',
      'J’ai dirigé l’équipe qui a développé le serveur MCP et l’a déployé sur Azure.',
      'Exemple de présentation générée à partir d’une consigne, avec couverture, page de détail et références.',
    ],
  ),
  entry(
    'translation',
    ['Azure AI Foundry', 'Mistral Large', 'React'],
    [
      'Translate without reformatting',
      'I led the team from prototype to production for a luxury group.',
      'Headings, images and paragraphs stay in place when the text changes language.',
      'A sample source document and its translation share the same heading, image and paragraph layout.',
    ],
    [
      'Traducir sin perder el formato',
      'Dirigí el proyecto para un grupo de lujo, del prototipo a la puesta en producción.',
      'Los títulos, las imágenes y los párrafos conservan su posición al cambiar de idioma.',
      'El documento de ejemplo y su traducción conservan el título, la imagen y la posición de los párrafos.',
    ],
    [
      'Traduire sans refaire la mise en page',
      'Pour un groupe de luxe, j’ai dirigé le projet du prototype à la production.',
      'Les titres, les images et les paragraphes conservent leur position dans le document traduit.',
      'Le titre, l’image et les paragraphes conservent leur position dans la traduction du document.',
    ],
  ),
];

export const engieLink =
  'https://www.linkedin.com/posts/david-thieblemont_azure-generativeai-hackaton-activity-7176991979359080449-WOLV';
const competitions = [
  entry(
    'sentinel',
    ['Hugging Face', 'Gradio'],
    [
      'SentinelOne',
      'We built an assistant that assesses climate risks at a home address.',
      'We placed second in AI Agents. The hackathon drew over 600 submissions across all categories.',
      'Wavestone’s runner-up announcement for the Gradio Agents & MCP Hackathon. Paul Barbaste, Tristan Darrigol and Clément Peponnet.',
    ],
    [
      'SentinelOne',
      'Nuestro asistente evalúa los riesgos climáticos de cada vivienda según su ubicación.',
      'Quedamos segundos en la categoría AI Agents. El hackathon reunió más de 600 proyectos entre todas las categorías.',
      'Anuncio de Wavestone del segundo puesto en Gradio Agents & MCP Hackathon. Paul Barbaste, Tristan Darrigol y Clément Peponnet.',
    ],
    [
      'SentinelOne',
      'Notre assistant évalue les risques climatiques à l’adresse d’un logement.',
      'Nous avons terminé deuxièmes dans la catégorie AI Agents. Le hackathon a réuni plus de 600 projets toutes catégories confondues.',
      'Affiche de Wavestone annonçant la deuxième place de Paul Barbaste, Tristan Darrigol et Clément Peponnet au hackathon Gradio Agents & MCP.',
    ],
  ),
  entry(
    'hackathon',
    ['SmolAgents', 'LiteLLM'],
    [
      'What precautions can I take?',
      'One agent assesses local risks. Another recommends precautions for the household.',
      'We combined the home’s location with public data on fires, water and local geography.',
      'Environmental data flows through specialised agents to local safety recommendations.',
    ],
    [
      '¿Qué precauciones puedo tomar?',
      'Un agente evalúa los riesgos locales. Otro recomienda medidas para proteger la vivienda.',
      'Cruzamos la ubicación de la vivienda con datos públicos sobre incendios, agua y geografía local.',
      'Los agentes cruzan datos ambientales y generan recomendaciones de seguridad locales.',
    ],
    [
      'Quelles précautions prendre ?',
      'Un agent évalue les risques locaux. Un autre conseille les habitants.',
      'Nous avons croisé l’adresse du logement avec des données publiques sur les incendies, l’eau et la géographie locale.',
      'Les agents analysent les données environnementales pour proposer des mesures de prévention locales.',
    ],
  ),
  entry(
    'engie-team',
    ['ServiceNow', 'Teams'],
    [
      'Microsoft × ENGIE',
      'Our assistant finds recurring fixes in past ServiceNow tickets.',
      'Our project placed in the top three at the hackathon.',
      'The hackathon team working together at Microsoft. Photograph by David Thieblemont.',
    ],
    [
      'Microsoft × ENGIE',
      'Nuestro asistente identifica soluciones recurrentes en el historial de incidencias de ServiceNow.',
      'Nuestro proyecto quedó entre los tres mejores del hackathon.',
      'El equipo durante el hackathon en Microsoft. Fotografía de David Thieblemont.',
    ],
    [
      'Microsoft × ENGIE',
      'Notre assistant repère les solutions récurrentes dans les anciens tickets ServiceNow.',
      'Notre projet a terminé parmi les trois premiers du hackathon.',
      'L’équipe du hackathon dans les locaux de Microsoft. Photo de David Thieblemont.',
    ],
  ),
  entry(
    'engie',
    ['Azure AI Foundry', 'Copilot Studio'],
    [
      'Ask about past incidents',
      'Support staff search ServiceNow from Teams to see how colleagues resolved similar incidents.',
      'We built the retrieval and generation pipeline (RAG) in Azure AI Foundry and integrated the assistant with Copilot Studio.',
      'Azure AI Foundry retrieves relevant ServiceNow tickets. Copilot Studio connects the assistant to Microsoft Teams.',
    ],
    [
      'Consultar incidencias anteriores',
      'Desde Teams, el personal de soporte consulta cómo se resolvieron incidencias similares en ServiceNow.',
      'Desarrollamos el sistema de búsqueda y generación (RAG) en Azure AI Foundry e integramos el asistente con Copilot Studio.',
      'Azure AI Foundry recupera incidencias de ServiceNow. Copilot Studio conecta el asistente a Microsoft Teams.',
    ],
    [
      'Interroger les anciens tickets',
      'Depuis Teams, le support retrouve dans ServiceNow comment ses collègues ont résolu des incidents similaires.',
      'Nous avons développé le moteur de recherche et de génération (RAG) sur Azure AI Foundry, puis intégré l’assistant avec Copilot Studio.',
      'Azure AI Foundry retrouve les tickets ServiceNow pertinents. Copilot Studio relie l’assistant à Microsoft Teams.',
    ],
  ),
];

export function catalogue(lang: Lang) {
  const local = (items: typeof snetor) => items.map((item) => item[lang]);
  return {
    platform: local(snetor),
    infrastructure: local(azure),
    deliveries: local(wavestone),
    hackathon: local(competitions),
  };
}
export const { platform, infrastructure, deliveries, hackathon } =
  catalogue('en');
