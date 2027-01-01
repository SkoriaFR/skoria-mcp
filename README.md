# Skoria MCP

[![Featured on TrustedMCP](https://trustedmcp.io/badge/s/2n3qys7cjpjdkja349uk.svg)](https://trustedmcp.io/l/2n3qys7cjpjdkja349uk)
[![AllMCPs Verified](https://allmcps.com/api/badge/skoria-d-mo-en-lecture-seule)](https://allmcps.com/mcp/skoria-d-mo-en-lecture-seule?verify=331eb9d8-8960-464e-9e75-0e5f5d5f59e7)

[![SkoriaFR/skoria-mcp MCP server](https://glama.ai/mcp/servers/SkoriaFR/skoria-mcp/badges/score.svg)](https://glama.ai/mcp/servers/SkoriaFR/skoria-mcp) · [Fiche Glama](https://glama.ai/mcp/servers/SkoriaFR/skoria-mcp) · [Démo au registre officiel MCP](https://registry.modelcontextprotocol.io/?q=skoria)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-skoriafr-skoria-mcp-8a8f8681/badge.svg)](https://www.tensorblock.co/mcp/servers/github-skoriafr-skoria-mcp-8a8f8681)


[Découvrir Skoria MCP](https://www.skoria.fr/mcp) · [ToolIndex](https://toolindex.org/) · [Documentation en français](https://skoriafr.github.io/skoria-mcp/) · [Installer les plugins](PLUGINS.md) · [Exemples JSON-RPC](examples/) · [Versions](https://github.com/SkoriaFR/skoria-mcp/releases)

Utilisez Claude Code, Codex ou un client MCP compatible avec le transport standard `stdio` pour préparer la revue d’un dossier [Skoria](https://www.skoria.fr/). Consultez les recettes d’une location meublée par bien ou celles d’une micro-entreprise par période. Le propriétaire décide de chaque ajout dans Skoria.

**English** · Skoria MCP connects Claude Code, Codex and other stdio clients to French furnished rental and micro-business records. Try either read-only sample without a Skoria account. Connected access requires a compatible Skoria service and a temporary token. Suggestions require owner approval.

## Essai immédiat

Avec Node.js 22 ou 24, Git et Bash ou Zsh, ouvrez une session sur des données fictives. Aucune dépendance npm. La démo de la passerelle fonctionne hors ligne. Les clients IA peuvent utiliser leurs propres services distants.

```sh
git clone https://github.com/SkoriaFR/skoria-mcp.git
cd skoria-mcp
node --test
SKORIA_MCP_DEMO=lmnp node skoria-mcp.mjs <<'MCP'
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"essai","version":"1.0"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"skoria_ventilation","arguments":{}}}
MCP
```

Le résultat de la seconde requête contient deux biens avec 840000 et 600000 centimes de recettes. Remplacez `lmnp` par `micro` pour obtenir janvier et février 2026. Les [exemples de sessions connectées](examples/) utilisent deux autres dossiers fictifs et montrent les validations et les refus de doublons.

## Installer depuis le catalogue Skoria

Les deux plugins intègrent le serveur MCP et la compétence de revue. Choisissez le bloc de votre client dans une version prenant en charge les plugins.

### Claude Code

```sh
claude plugin marketplace add SkoriaFR/skoria-mcp
claude plugin install skoria@skoriafr
SKORIA_MCP_DEMO=lmnp claude
```

Dans Claude Code, lancez `/skoria:revue-skoria Quels mouvements restent à rapprocher ?`

### Codex CLI

```sh
codex plugin marketplace add SkoriaFR/skoria-mcp
codex plugin add skoria@skoriafr
SKORIA_MCP_DEMO=micro codex
```

Demandez à Codex de faire une revue Skoria par période. Vérifiez que janvier est verrouillé et que février reste à relire. Si votre version ignore `plugin add`, consultez le [guide d’installation](PLUGINS.md).

## Utiliser son dossier

Dans **Assistant et MCP**, choisissez le dossier, une durée et les droits. Pour un espace avec accès distant, transmettez au processus la valeur HTTPS fournie par Skoria dans `SKORIA_MCP_URL` et le jeton temporaire via `SKORIA_MCP_TOKEN`. Retirez `SKORIA_MCP_DEMO` et `SKORIA_LOCAL_PORT`. Sans URL, la passerelle s’adresse à une installation locale sur `127.0.0.1:3984` par défaut. Le service métier est distinct de ce dépôt.

La passerelle traite la session MCP sur stdio et traduit les appels d’outils en requêtes vers l’API Skoria. Ne publiez jamais le jeton, y compris dans une configuration de projet. Un client peut conserver les résultats ou les transmettre à son fournisseur. [Connexion, droits et révocation](https://skoriafr.github.io/skoria-mcp/connexion.html).

| Outil | Résultat |
| --- | --- |
| `skoria_resume` | Indicateurs en centimes, version et disponibilité des propositions |
| `skoria_ventilation` | Détail par bien LMNP ou période Micro |
| `skoria_controles` | Anomalies et points à vérifier |
| `skoria_proposer` | Suggestion conditionnelle en attente de validation, absente de la démo |

Le protocole ne permet ni validation par l’assistant, ni paiement, ni télétransmission. Retrouvez les [schémas et réponses](https://skoriafr.github.io/skoria-mcp/reference.html), les [dépannages](https://skoriafr.github.io/skoria-mcp/depannage.html) et le [paquet MCPB de démonstration](distribution/).

## Contribuer

Lancez `node --test` avant une modification. Maintenez identiques les copies de la passerelle à la racine et dans [plugins/skoria](plugins/skoria/). Les tests vérifient les catalogues, le protocole, les deux démonstrations et le transport HTTPS simulé. Utilisez des données fictives pour [signaler un problème](https://github.com/SkoriaFR/skoria-mcp/issues).

[Licence MIT](LICENSE) sur la passerelle, les plugins et leur documentation. Le serveur métier privé et les droits sur la marque Skoria restent distincts.

[Guide LMNP](https://www.skoria.fr/guides/lmnp) · [Simulateurs](https://www.skoria.fr/simulateurs) · [Annuaire des cabinets](https://www.skoria.fr/annuaire/experts-comptables)
