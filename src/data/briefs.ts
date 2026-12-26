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
      'Staff get training, licences and support.',
      'I lead the group’s AI rollout through the Hub. Staff submit ideas and check which data they can use with each tool.',
      'The AI Hub connects staff to training, ideas, licences and governance.',
    ],
    [
      'Snetor AI Hub',
      'Formación, licencias y soporte.',
      'Dirijo la adopción de la IA en el grupo desde el Hub. Aquí se proponen proyectos y se consulta qué datos admite cada herramienta.',
      'El Hub reúne formación, propuestas, licencias y normas de uso.',
    ],
    [
      'Snetor AI Hub',
      'Un seul portail pour se former et obtenir une licence.',
      'Je pilote le déploiement de l’IA dans le groupe via le Hub. Les équipes y proposent des projets et vérifient quelles données utiliser avec chaque outil.',
      'Le Hub réunit les formations, les demandes de licence, les propositions de projets et les règles d’usage.',
    ],
  ),
  entry(
    'pim',
    ['Claude Enterprise', 'MCP', 'Azure SQL'],
    [
      'Product data in Claude',
      'Teams find and update product records directly in Claude.',
      'I built a custom MCP server that gives Claude Enterprise read and write access to our product information system (PIM).',
      'Claude Enterprise reads and writes product records through a custom MCP server.',
    ],
    [
      'Productos en Claude',
      'Los equipos consultan y actualizan fichas desde Claude.',
      'Creé un servidor MCP propio que permite a Claude Enterprise leer y editar datos en nuestro sistema de información de productos (PIM).',
      'Claude Enterprise lee y escribe fichas del PIM mediante un servidor MCP propio.',
    ],
    [
      'Le catalogue dans Claude',
      'Les équipes consultent et modifient les fiches produits depuis Claude.',
      'J’ai développé un serveur MCP sur mesure qui donne à Claude Enterprise un accès en lecture et en écriture au catalogue produits (PIM).',
      'Claude Enterprise lit et met à jour les fiches du PIM via un serveur MCP sur mesure.',
    ],
  ),
  entry(
    'pim-agents',
    ['PIM', 'GitHub Actions', 'Azure'],
    [
      'Agentic PIM',
      'Agents turn staff feedback into software updates.',
      'When a team reports a bug or suggests a change, agents write the code and deploy the update autonomously.',
      'A bug report or suggestion starts an autonomous cycle of development and deployment.',
    ],
    [
      'PIM con agentes',
      'Los agentes convierten las sugerencias en mejoras del PIM.',
      'Cuando un equipo comunica un fallo o propone una mejora, los agentes programan el cambio y lo despliegan de forma autónoma.',
      'Un aviso de error o una propuesta inicia el desarrollo y despliegue autónomos.',
    ],
    [
      'PIM agentique',
      'Les agents améliorent le PIM à partir des retours métiers.',
      'Quand une équipe signale un bug ou propose une évolution, les agents écrivent le code et déploient la mise à jour en autonomie.',
      'Un signalement ou une suggestion déclenche le développement et le déploiement autonomes de la mise à jour.',
    ],
  ),
  entry(
    'freight',
    [],
    [
      'Ocean freight',
      'Sales teams check freight rates before quoting.',
      'The freight team built a weekly view of rates by port. Sales staff use it to prepare quotes.',
      'An illustration of ocean freight rates compared by port and week. No commercial data is shown.',
    ],
    [
      'Flete marítimo',
      'El equipo comercial consulta el flete antes de cotizar.',
      'El equipo de transporte creó una vista semanal de tarifas por puerto para preparar ofertas.',
      'Comparación ilustrativa del flete por puerto y semana, sin datos comerciales.',
    ],
    [
      'Fret maritime',
      'Les commerciaux vérifient les tarifs avant chaque devis.',
      'L’équipe transport a créé un tableau qui compare les tarifs de fret par port et par semaine.',
      'Exemple de comparaison des tarifs de fret par port et par semaine, avec des données fictives.',
    ],
  ),
];

const azure = [
  entry(
    'landing-zone',
    ['Terraform', 'GitHub Actions', 'Azure'],
    [
      'Azure infrastructure',
      'Apps stayed online during a network migration.',
      'I defined the network and application infrastructure in Terraform. My team can review changes before deployment.',
      'GitHub Actions and Terraform provision the Azure infrastructure for production apps.',
    ],
    [
      'Infraestructura Azure',
      'Las aplicaciones siguieron funcionando durante la migración de red.',
      'Definí la red y la infraestructura en Terraform. Mi equipo revisa los cambios antes del despliegue.',
      'GitHub Actions y Terraform crean la infraestructura de las aplicaciones en Azure.',
    ],
    [
      'Infrastructure Azure',
      'Les applications sont restées accessibles pendant la migration réseau.',
      'J’ai décrit le réseau et l’infrastructure des applications dans Terraform. Mon équipe peut vérifier les changements avant leur déploiement.',
      'GitHub Actions et Terraform créent les ressources Azure des applications en production.',
    ],
  ),
  entry(
    'paved-road',
    ['Container Apps', 'GitHub Actions', 'OIDC'],
    [
      'App deployment',
      'A reviewed YAML file deploys an application.',
      'I built a shared setup for identity, storage and networking. GitHub Actions signs in without stored cloud secrets.',
      'A deployment file goes through code review and Terraform to Azure Container Apps.',
    ],
    [
      'Despliegue de aplicaciones',
      'Un archivo YAML revisado basta para desplegar una aplicación.',
      'Preparé una base común de identidad, almacenamiento y red. GitHub Actions accede a Azure sin guardar secretos de acceso.',
      'El archivo de despliegue pasa por revisión y Terraform antes de llegar a Azure Container Apps.',
    ],
    [
      'Déploiement sur Azure',
      'Un fichier YAML validé suffit pour déployer une application.',
      'J’ai mutualisé la gestion des identités, du stockage et du réseau. GitHub Actions se connecte à Azure sans stocker de secret.',
      'Après revue du fichier de configuration, Terraform déploie l’application sur Azure Container Apps.',
    ],
  ),
  entry(
    'gateway',
    ['LiteLLM', 'Entra ID', 'Azure'],
    [
      'AI gateway',
      'Teams set a spending limit for each app.',
      'I put model access behind a shared gateway. Teams can switch providers without changing application code.',
      'Applications share a LiteLLM gateway with separate budgets and access to models in the EU.',
    ],
    [
      'Acceso a modelos',
      'Cada equipo fija un límite de gasto por aplicación.',
      'Centralicé el acceso a los modelos. Los equipos pueden cambiar de proveedor sin tocar el código de la aplicación.',
      'Las aplicaciones comparten una pasarela LiteLLM con presupuestos separados y modelos en la UE.',
    ],
    [
      'Accès aux modèles',
      'Chaque équipe fixe un plafond de dépenses par application.',
      'J’ai centralisé l’accès aux modèles pour que les équipes puissent changer de fournisseur sans modifier leur code.',
      'La passerelle LiteLLM donne accès aux modèles hébergés dans l’Union européenne et gère un budget par application.',
    ],
  ),
];

const wavestone = [
  entry(
    'consultants',
    ['LibreChat', 'LiteLLM', 'Azure'],
    [
      'AI for consultants',
      'One sign-in gives access to models, tools and agents.',
      'I helped launch the platform that Wavestone used to analyse interviews for its strategy review.',
      'A shared sign-in connects consultants to models, agents and MCP tools through LiteLLM.',
    ],
    [
      'IA para consultores',
      'Una sola cuenta para modelos, herramientas y agentes.',
      'Participé en el lanzamiento de la plataforma que Wavestone usó para analizar entrevistas durante su revisión estratégica.',
      'Una cuenta da acceso a modelos, agentes y herramientas MCP mediante LiteLLM.',
    ],
    [
      'L’IA des consultants',
      'Une seule connexion pour accéder aux modèles, outils et agents.',
      'J’ai contribué au lancement de la plateforme utilisée par Wavestone pour analyser les entretiens de sa revue stratégique.',
      'Après authentification, les consultants accèdent aux modèles, aux agents et aux outils MCP via LiteLLM.',
    ],
  ),
  entry(
    'procurement',
    ['Dataiku', 'Python'],
    [
      'Purchase reviews',
      'Automated checks cut review time.',
      'We combined a manufacturer’s purchasing rules with confidence scores from AI agents.',
      'Dataiku combines business rules and agent confidence scores to review purchases.',
    ],
    [
      'Revisión de compras',
      'Los controles automáticos acortaron la revisión.',
      'Combinamos las reglas de compra de un fabricante con los niveles de confianza de los agentes de IA.',
      'Dataiku combina reglas de negocio e indicadores de confianza para revisar compras.',
    ],
    [
      'Contrôle des achats',
      'L’automatisation a réduit les délais de vérification.',
      'Nous avons combiné les règles d’achat d’un industriel et les scores de confiance des agents IA.',
      'Dataiku croise les règles métier et les scores de confiance des agents pour contrôler les achats.',
    ],
  ),
  entry(
    'mcp',
    ['FastMCP', 'AKS', 'Docker'],
    [
      'Tools for agents',
      'Teams automate reports and run Python in isolation.',
      'I led deployment on Kubernetes and integrated the tools with Microsoft 365.',
      'Kubernetes hosts web search, report generation and a Python sandbox.',
    ],
    [
      'Herramientas para agentes',
      'Los equipos automatizan informes y ejecutan Python en entornos aislados.',
      'Dirigí el despliegue en Kubernetes y la integración con Microsoft 365.',
      'Kubernetes aloja búsquedas web, generación de informes y un entorno aislado para Python.',
    ],
    [
      'Outils pour agents',
      'Les équipes automatisent leurs rapports et exécutent Python en environnement isolé.',
      'J’ai piloté le déploiement sur Kubernetes et intégré les outils à Microsoft 365.',
      'Kubernetes héberge la recherche web, la génération de rapports et un environnement Python isolé.',
    ],
  ),
  entry(
    'slides',
    ['MCP', 'Docker', 'Azure'],
    [
      'Slide generation',
      'A prompt creates a formatted presentation.',
      'My team automated proposal and CV layouts with security checks on Azure.',
      'A prompt becomes a title slide, a detailed page and a reference slide. Sample layouts.',
    ],
    [
      'Presentaciones',
      'Una instrucción genera una presentación con formato.',
      'Mi equipo automatizó el diseño de propuestas y currículos con controles de seguridad en Azure.',
      'Una instrucción genera una portada, una página de detalle y otra de referencias. Ejemplo ilustrativo.',
    ],
    [
      'Création de présentations',
      'Une consigne suffit pour générer une présentation mise en page.',
      'Mon équipe a automatisé la mise en page des offres et des CV, avec des contrôles de sécurité sur Azure.',
      'Exemple de présentation générée à partir d’une consigne, avec couverture, page de détail et références.',
    ],
  ),
  entry(
    'translation',
    ['Azure AI Foundry', 'Mistral Large', 'React'],
    [
      'Document translation',
      'Translated documents keep their original layout.',
      'I led the team from prototype to production for a luxury group.',
      'A sample source document and its translation share the same heading, image and paragraph layout.',
    ],
    [
      'Traducción de documentos',
      'Los documentos traducidos conservan el diseño original.',
      'Dirigí el equipo desde el prototipo hasta la puesta en producción para un grupo del sector del lujo.',
      'El documento de ejemplo y su traducción conservan el título, la imagen y la posición de los párrafos.',
    ],
    [
      'Traduction de documents',
      'Les documents traduits gardent leur mise en page.',
      'Pour un groupe de luxe, j’ai dirigé l’équipe du prototype à la mise en production.',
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
      'Households get advice on local climate risks.',
      'Our team took second place in the AI Agents category. The hackathon drew over 600 submissions across all categories.',
      'Wavestone’s runner-up announcement for the Gradio Agents & MCP Hackathon. Paul Barbaste, Tristan Darrigol and Clément Peponnet.',
    ],
    [
      'SentinelOne',
      'Consejos para hogares ante riesgos climáticos locales.',
      'Quedamos segundos en la categoría de agentes de IA. El concurso recibió más de 600 propuestas entre todas las categorías.',
      'Anuncio de Wavestone del segundo puesto en Gradio Agents & MCP Hackathon. Paul Barbaste, Tristan Darrigol y Clément Peponnet.',
    ],
    [
      'SentinelOne',
      'Les habitants reçoivent des conseils adaptés aux risques climatiques locaux.',
      'Notre équipe a terminé deuxième dans la catégorie AI Agents. Le hackathon a réuni plus de 600 projets toutes catégories confondues.',
      'Affiche de Wavestone annonçant la deuxième place de Paul Barbaste, Tristan Darrigol et Clément Peponnet au hackathon Gradio Agents & MCP.',
    ],
  ),
  entry(
    'hackathon',
    ['SmolAgents', 'LiteLLM'],
    [
      'Local precautions',
      'One agent assesses the risk. Another recommends precautions.',
      'The agents combine public data on fire, water and geography with the household’s location.',
      'Environmental data flows through specialised agents to local safety recommendations.',
    ],
    [
      'Prevención local',
      'Un agente evalúa el riesgo. Otro recomienda precauciones.',
      'Los agentes combinan datos públicos sobre incendios, agua y geografía con la ubicación de la vivienda.',
      'Los agentes cruzan datos ambientales y generan recomendaciones de seguridad locales.',
    ],
    [
      'Prévention locale',
      'Un agent évalue le risque, un autre recommande les précautions à prendre.',
      'Les agents croisent la localisation du logement avec les données publiques sur les incendies, l’eau et la géographie locale.',
      'Les agents analysent les données environnementales pour proposer des mesures de prévention locales.',
    ],
  ),
  entry(
    'engie-team',
    ['ServiceNow', 'Teams'],
    [
      'Microsoft × ENGIE',
      'IT teams spot recurring fixes in past tickets.',
      'Our project placed in the top three. We connected a retrieval-augmented assistant to ServiceNow to identify patterns in how incidents were resolved.',
      'The hackathon team working together at Microsoft. Photograph by David Thieblemont.',
    ],
    [
      'Microsoft × ENGIE',
      'El equipo de TI identifica soluciones recurrentes en incidencias anteriores.',
      'Nuestro proyecto quedó entre los tres mejores. Conectamos un asistente a ServiceNow para identificar patrones en la resolución de incidencias.',
      'El equipo durante el hackathon en Microsoft. Fotografía de David Thieblemont.',
    ],
    [
      'Microsoft × ENGIE',
      'Le support repère les solutions récurrentes dans les anciens tickets.',
      'Notre projet a fini parmi les trois premiers. Nous avons relié un assistant à ServiceNow pour analyser les méthodes de résolution des incidents informatiques.',
      'L’équipe du hackathon dans les locaux de Microsoft. Photo de David Thieblemont.',
    ],
  ),
  entry(
    'engie',
    ['Azure AI Foundry', 'Copilot Studio'],
    [
      'Ticket history in Teams',
      'Support staff can query ServiceNow from Teams.',
      'We built the retrieval and generation pipeline (RAG) in Azure AI Foundry. Copilot Studio brought the custom chatbot into Microsoft Teams.',
      'Azure AI Foundry retrieves relevant ServiceNow tickets. Copilot Studio connects the assistant to Microsoft Teams.',
    ],
    [
      'Historial en Teams',
      'Soporte consulta ServiceNow desde Teams.',
      'Creamos el sistema de recuperación y generación (RAG) en Azure AI Foundry. Con Copilot Studio integramos el asistente en Microsoft Teams.',
      'Azure AI Foundry recupera incidencias de ServiceNow. Copilot Studio conecta el asistente a Microsoft Teams.',
    ],
    [
      'Les tickets dans Teams',
      'Le support interroge ServiceNow depuis Teams.',
      'Nous avons développé le moteur de recherche et de génération (RAG) sur Azure AI Foundry, puis intégré le chatbot à Microsoft Teams avec Copilot Studio.',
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
