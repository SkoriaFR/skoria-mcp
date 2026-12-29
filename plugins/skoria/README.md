# Skoria pour Claude Code et Codex

Le plugin fournit une passerelle MCP et la compétence `revue-skoria`. Elle détaille les montants par bien ou par période et prépare une liste de contrôles. La validation des propositions reste dans Skoria.

## Essai avec des données fictives

Utilisez Node.js 22 ou 24 et une version du client qui propose la commande `plugin`. Dans un terminal Bash ou Zsh sans jeton Skoria, choisissez un client.

**Claude Code**

```sh
claude plugin marketplace add SkoriaFR/skoria-mcp
claude plugin install skoria@skoriafr
SKORIA_MCP_DEMO=lmnp claude
```

**Codex CLI**

```sh
codex plugin marketplace add SkoriaFR/skoria-mcp
codex plugin add skoria@skoriafr
SKORIA_MCP_DEMO=micro codex
```

Demandez « Utilise la compétence revue-skoria pour résumer mon dossier fictif et indiquer les contrôles à effectuer. » Ces deux clients acceptent les profils `lmnp` et `micro`. La démonstration ne contacte pas le serveur de Skoria. Le client IA peut envoyer les résultats à son fournisseur.

Un dossier réel demande un accès temporaire depuis **Assistant et MCP**. Pour une connexion distante, utilisez uniquement l’URL HTTPS fournie par votre espace dans `SKORIA_MCP_URL` et le jeton temporaire dans `SKORIA_MCP_TOKEN`. Sans URL, la passerelle attend le serveur Skoria sur le même ordinateur. Ne transmettez jamais le jeton à l’assistant ni dans un ticket. Consultez le [guide complet d’installation et de confidentialité](https://github.com/SkoriaFR/skoria-mcp/blob/main/PLUGINS.md) et la [documentation des outils](https://skoriafr.github.io/skoria-mcp/).

Le code du plugin est sous [licence MIT](LICENSE). La marque, le logo et le serveur métier de [Skoria](https://www.skoria.fr/) sont exclus de cette licence.
