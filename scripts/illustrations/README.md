# Illustrations des réalisations

Les treize schémas SVG sont dessinés en code. `npm run prerender` les écrit dans `public/studies/`. Les logos sont intégrés aux fichiers pendant la génération. Le navigateur n’a besoin d’aucun service tiers.

Les schémas expliquent un principe de fonctionnement. Les icônes, tracés, documents et interfaces stylisées ne représentent aucun volume mesuré, relevé de production ni document client. Les courbes de niveau du hackathon sont illustratives. Les seules captures d’interface proviennent de la démo publique du hackathon.

## Sources des marques

Les images PNG, WebP et le SVG Hugging Face proviennent de `public/logos/` dans le dépôt d’origine. Les six silhouettes de `marks/` proviennent de [Simple Icons 16.41.0](https://github.com/simple-icons/simple-icons/tree/16.41.0/icons), avec [licence CC0 du jeu d’icônes](marks/LICENSE.md). Le générateur applique une couleur de contraste à ces silhouettes.

Sources référencées par Simple Icons pour les marques utilisées

- [Dataiku](https://www.dataiku.com/company/media-kit/)
- [Gradio](https://www.gradio.app)
- [Kubernetes](https://github.com/kubernetes/kubernetes/tree/cac53883f4714452f3084a22e4be20d042a9df33/logo)
- [Mistral AI](https://chat.mistral.ai)
- [Model Context Protocol](https://github.com/modelcontextprotocol/docs/blob/573dc60c2e7aab2605b29d0bf27194aa7b02e4fb/logo/light.svg)
- [Python](https://www.python.org/community/logos/)

Les logos identifient les technologies employées. Chaque titulaire conserve ses droits de marque. L’utilisation des fichiers ne vaut ni approbation par leurs titulaires ni autorisation générale de réutilisation.

## Captures de SentinelOne

La [version du hackathon](https://github.com/clementpep/sentinelone-hf-hackathon/tree/f3dfa8aafa9f77f0a747d473f0f6278347045c1e) est annoncée sous licence MIT dans son README. Son composant [ClimateRiskUI](https://github.com/clementpep/sentinelone-hf-hackathon/blob/f3dfa8aafa9f77f0a747d473f0f6278347045c1e/ui/ui.py) a été exécuté en local avec Python 3.12.14 et Gradio 5.33.0. Pour isoler le formulaire, l’import de `ClimateRiskOrchestrator` a été remplacé par une classe inactive qui refuse toute analyse. La capture utilise `ClimateRiskUI(None).create_interface()`, sans partage, avec les requêtes externes bloquées.

Les deux images dans `public/screens/` sont des captures Chromium sans retouche du panneau de saisie en thème sombre, fenêtre de 960 × 930 pixels, facteur d’échelle 1,5.

- `sentinel.png` montre le sélecteur initial sur Lorient, France, profil grand public.
- `query.png` montre l’onglet de saisie libre avec la question d’exemple du projet sur les feux de forêt à Los Angeles.

Aucune clé, donnée personnelle ou requête d’inférence. Ces captures montrent le parcours de saisie uniquement.
