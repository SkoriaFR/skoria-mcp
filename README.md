# Skoria MCP

Consultez un dossier de location meublée ou de micro-entreprise depuis un client compatible avec le Model Context Protocol (MCP). La passerelle relie le client à [Skoria](https://www.skoria.fr/) sur votre ordinateur via le transport standard `stdio`.

**Prérequis** — Node.js 22 ou 24, un client MCP et une installation locale de Skoria avec le module **Assistant et MCP**. Le serveur métier est distribué séparément. Le site public seul ne permet pas de se connecter.

## Premier essai

```sh
git clone https://github.com/SkoriaFR/skoria-mcp.git
cd skoria-mcp
node --test
```

1. Vérifiez que les deux tests réussissent. Ils utilisent un serveur fictif et des identifiants temporaires.
2. Dans Skoria, autorisez un seul dossier en lecture pour 15 minutes. Activez **Connecter un client MCP** et copiez le jeton.
3. Configurez le client avec la commande `node`, le chemin absolu de `skoria-mcp.mjs` en argument et le secret `SKORIA_MCP_TOKEN` dans son environnement privé.
4. Laissez Skoria ouvert. Demandez à votre assistant « Quels points dois-je vérifier avant la clôture ? » puis révoquez l’accès après votre essai.

[Documentation technique et exemples](https://skoriafr.github.io/skoria-mcp/) · [Guide de la location meublée](https://www.skoria.fr/guides/lmnp) · [Simulateur de charges](https://www.skoria.fr/simulateurs/charges)

Le client peut transmettre les résultats à un fournisseur externe. Vérifiez ses paramètres de confidentialité. Ne joignez jamais de jeton, de données comptables ou de justificatif à un ticket public.
