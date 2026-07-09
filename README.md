# CMO PRO — Agent Directeur Marketing IA

Structure à plat (aucun sous-dossier) pour faciliter le déploiement depuis mobile via GitHub + Render.

## Fichiers

- server.js — serveur Express, assemble automatiquement tous les fichiers "part-XX-....txt"
- package.json — dépendances
- index.html — interface de chat
- part-01-....txt à part-15-....txt — les 15 parties du prompt système (le "cerveau" de l'agent)

## Ajouter une nouvelle partie du prompt

1. Crée un nouveau fichier "part-16-nom-du-sujet.txt" à la racine du dépôt GitHub.
2. Colle le contenu dedans, commit.
3. Sur Render : va dans ton service > Manual Deploy > Deploy latest commit (ou active l'auto-deploy).

## Déploiement sur Render

1. Crée un compte sur render.com
2. New > Web Service > connecte ton dépôt GitHub "cmo-pro"
3. Build Command : npm install
4. Start Command : node server.js
5. Ajoute la variable d'environnement OPENROUTER_API_KEY dans Environment
6. Deploy

## Vérifier l'état du prompt

https://<ton-service>.onrender.com/admin/prompt-status
