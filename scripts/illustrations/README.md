# Illustrations des réalisations

Les quatorze schémas sont dessinés en code. `makeStudies()` produit un SVG par schéma et par langue. La commande `npm run prerender` écrit la version anglaise dans `public/studies/`, la version espagnole dans `public/studies/es/` et la version française dans `public/studies/fr/`. Chaque fichier intègre ses propres logos, sans requête vers un service tiers.

Les tracés et les documents stylisés expliquent un principe de fonctionnement. Les courbes du fret maritime et celles de la carte des risques sont illustratives. Elles ne proviennent d’aucun tarif, relevé de production ni document client.

## Sources des marques

Le générateur utilise les logos du dépôt d’origine dans `public/logos/` ainsi que les sources complémentaires ci-dessous.

### Simple Icons

Six silhouettes du dossier `marks/` proviennent de [Simple Icons 16.41.0](https://github.com/simple-icons/simple-icons/tree/16.41.0/icons), distribué sous [licence CC0](marks/LICENSE.md). Le générateur applique une couleur de contraste à ces silhouettes.

Sources référencées par Simple Icons pour les marques utilisées

- [Dataiku](https://www.dataiku.com/company/media-kit/)
- [Gradio](https://www.gradio.app)
- [Kubernetes](https://github.com/kubernetes/kubernetes/tree/cac53883f4714452f3084a22e4be20d042a9df33/logo)
- [Mistral AI](https://chat.mistral.ai)
- [Model Context Protocol](https://github.com/modelcontextprotocol/docs/blob/573dc60c2e7aab2605b29d0bf27194aa7b02e4fb/logo/light.svg)
- [Python](https://www.python.org/community/logos/)

### Microsoft et ServiceNow

Le schéma du hackathon Microsoft × ENGIE intègre trois icônes conservées dans leur format d’origine. La licence de Simple Icons ne s’applique pas à ces fichiers.

- `copilot-studio.svg` provient du fichier `CopilotStudio_scalable.svg` de l’[archive des icônes Power Platform](https://learn.microsoft.com/en-us/power-platform/guidance/icons).
- `teams.png` provient de la [fiche du connecteur Microsoft Teams](https://learn.microsoft.com/en-us/connectors/teams/).
- `servicenow.png` provient de la [fiche du connecteur ServiceNow](https://learn.microsoft.com/en-us/connectors/service-now/).

Les logos identifient les technologies employées. Chaque titulaire conserve ses droits de marque. L’utilisation des fichiers ne vaut ni approbation par leurs titulaires ni autorisation générale de réutilisation.

## Portrait, événements et insignes

- Le portrait transmis est aussi la [photo de profil GitHub de Clément Peponnet](https://github.com/clementpep.png). La copie carrée locale de 460 px est cadrée par CSS.
- L’affiche de l’équipe lauréate est issue de la [publication de Wavestone](https://www.linkedin.com/posts/wavestone_were-proud-to-share-that-our-team-took-2nd-activity-7342848701075189761-Z-DY).
- Les photographies de l’équipe et du lieu proviennent de la [publication de David Thieblemont](https://www.linkedin.com/posts/david-thieblemont_azure-generativeai-hackaton-activity-7176991979359080449-WOLV). Les textes alternatifs indiquent le crédit.
- Les insignes sont ceux du [profil public](https://github.com/clementpep?tab=achievements). Les URL des fichiers GitHub figurent dans `src/sections/achievements.ts`.

Ces éléments restent la propriété de leurs auteurs respectifs. La licence du code ne confère pas de droits supplémentaires sur ces images.
