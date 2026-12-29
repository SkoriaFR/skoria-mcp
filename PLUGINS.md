# Installer Skoria dans Claude Code ou Codex

Le plugin regroupe la passerelle MCP et la compétence `revue-skoria` dans un paquet commun. Cette compétence lit les indicateurs et les contrôles du dossier, puis distingue les montants par bien en location meublée ou par période en micro-entreprise. Le catalogue `skoriafr` est tenu par [Skoria](https://www.skoria.fr/) dans ce dépôt. L’installation depuis GitHub est indépendante des annuaires officiels des éditeurs.

## Choisir un point de départ

- **Essai** — Utilisez les données fictives LMNP ou micro-entreprise. Aucun jeton, compte Skoria ou serveur métier requis. La passerelle ne fait aucun appel réseau en démonstration. L’installation et votre client IA peuvent nécessiter une connexion et un compte chez le fournisseur.
- **Dossier réel** — Préparez un dossier Skoria, le module **Assistant et MCP** et un accès temporaire. Les données transmises à un client tiers peuvent être partagées avec son fournisseur. Vérifiez ses paramètres de confidentialité.

Les exemples utilisent Bash ou Zsh, Git et Node.js 22 ou 24 accessible via `node`. Choisissez un client et vérifiez que sa commande `plugin` est disponible. Évitez d’ajouter une deuxième fois le serveur dans la configuration MCP du client.

## Claude Code

Dans le terminal, installez le catalogue, puis le plugin.

```sh
claude plugin --help
claude plugin marketplace add SkoriaFR/skoria-mcp
claude plugin install skoria@skoriafr
```

Ouvrez une session avec les données fictives de deux logements.

```sh
SKORIA_MCP_DEMO=lmnp claude
```

Dans Claude Code, utilisez `/mcp` pour vérifier la connexion, puis saisissez la commande suivante.

```text
/skoria:revue-skoria Quels sont les montants par logement et les points à vérifier ?
```

Le rapport doit identifier la démonstration, montrer 8 400 € de recettes pour le premier logement et 6 000 € pour le second. Il doit aussi signaler deux mouvements à rapprocher et une charge sans justificatif lié.

## Codex CLI

```sh
codex plugin --help
codex plugin marketplace add SkoriaFR/skoria-mcp
codex plugin add skoria@skoriafr
SKORIA_MCP_DEMO=micro codex
```

Dans Codex, ouvrez `/mcp` pour retrouver le serveur `skoria`. Sélectionnez la compétence `revue-skoria` dans le menu des compétences ou demandez explicitement son utilisation.

> Utilise la compétence revue-skoria. Pour chaque période du dossier fictif, indique les recettes en euros et précise quelle période est verrouillée.

Vous devez retrouver 2 250 € en janvier 2026 et 2 500 € en février. Janvier est verrouillé. Février est un brouillon à relire.

Les profils `lmnp` et `micro` fonctionnent dans les deux clients. Quittez la session et choisissez une autre valeur au prochain lancement pour changer de profil.

## Consulter un dossier réel

1. Dans **Assistant et MCP**, sélectionnez le dossier et une durée courte. Cochez **Connecter un client MCP** et laissez les propositions désactivées pour le premier essai.
2. Choisissez la connexion proposée par votre espace Skoria.
   - **Accès distant** — Si l’espace vous donne une adresse MCP, fournissez l’URL HTTPS complète dans `SKORIA_MCP_URL` au processus du client. Laissez `SKORIA_LOCAL_PORT` et `SKORIA_MCP_DEMO` absentes. Reprenez l’adresse fournie sans la modifier et gardez le jeton séparé de l’URL.
   - **Installation locale** — Gardez Skoria ouvert sur le même ordinateur. Sans `SKORIA_MCP_URL`, la passerelle utilise `127.0.0.1:3984`. Si le port a changé, fournissez `SKORIA_LOCAL_PORT` au processus du client.
3. Quittez la démonstration. Lancez le client sans `SKORIA_MCP_DEMO` et avec le jeton temporaire dans `SKORIA_MCP_TOKEN`. Utilisez votre gestionnaire de secrets ou la saisie masquée ci-dessous. N’écrivez le jeton ni dans une commande ni dans le dépôt.
4. Demandez une synthèse en lecture seule. À la fin de la session, révoquez l’accès dans Skoria et fermez le client.

Exemple en **Bash** pour Codex avec la connexion choisie à l’étape 2. Pour Claude Code, remplacez la ligne `codex` par `claude`. Le sous-shell limite la durée de la variable au processus lancé et à ses descendants. D’autres outils du même client peuvent y accéder. N’utilisez ce mode qu’avec des extensions et des projets de confiance.

```bash
(
  unset SKORIA_MCP_DEMO
  read -rs -p 'Jeton temporaire Skoria > ' SKORIA_MCP_TOKEN || exit 1
  printf '\n'
  export SKORIA_MCP_TOKEN
  codex
)
```

### Préparer une proposition

Activez les propositions dans Skoria uniquement si nécessaire. La présence de `skoria_proposer` dépend aussi de l’état du dossier. La compétence demande confirmation avant l’envoi. Le propriétaire doit ensuite accepter ou refuser dans Skoria. En cas de délai dépassé, consultez les propositions en attente avant de réessayer pour éviter un doublon. La démonstration offre exclusivement les trois outils de lecture.

## Diagnostiquer un problème

| Symptôme | Vérification |
| --- | --- |
| Sous-commande `plugin` inconnue | Vérifiez `claude --version` ou `codex --version` et le chemin du binaire dans le terminal. Utilisez une version qui expose la commande ou suivez la [configuration MCP directe](https://skoriafr.github.io/skoria-mcp/). |
| Catalogue absent | Vérifiez l’accès à GitHub puis consultez `claude plugin marketplace list` ou `codex plugin marketplace list`. |
| Plugin installé, serveur absent | Relancez le client. Essayez `SKORIA_MCP_DEMO=lmnp claude mcp list` ou `codex mcp list`. Cette dernière commande montre la configuration, sans confirmer à elle seule la connexion. |
| Le processus se ferme | Vérifiez `node --version`, choisissez une seule source de données et relancez le client. Pour la démonstration, laissez les variables de connexion réelles absentes. |
| Les appels sont refusés | Vérifiez la durée et les droits dans Skoria. Renouvelez l’accès si besoin, puis redémarrez le client avec le nouveau jeton. |

Pour [signaler un problème](https://github.com/SkoriaFR/skoria-mcp/issues), donnez les versions du client et de Node, le profil fictif et l’étape en échec. Excluez tout jeton et toute donnée réelle.

## Retirer le plugin

Révoquez d’abord les accès réels dans Skoria. Exécutez le bloc de votre client.

**Claude Code**

```sh
claude plugin uninstall skoria@skoriafr
claude plugin marketplace remove skoriafr
```

**Codex CLI**

```sh
codex plugin remove skoria@skoriafr
codex plugin marketplace remove skoriafr
```

## Vérifier la distribution

Dans une copie du dépôt, `node --test` vérifie les échanges simulés, les définitions des deux catalogues et l’identité de la passerelle embarquée. Relancez aussi les contrôles Claude Code avant une publication.

```sh
claude plugin validate .claude-plugin/marketplace.json --strict
claude plugin validate plugins/skoria --profile directory --strict
```

Les manifestes [Claude Code](plugins/skoria/.claude-plugin/plugin.json) et [Codex](plugins/skoria/.codex-plugin/plugin.json) pointent sur la même passerelle autonome. Après une modification de `skoria-mcp.mjs`, recopiez ce fichier sous `plugins/skoria/`, puis mettez à jour les versions ensemble. Une nouvelle installation doit fonctionner sans dépendre de fichiers situés en dehors de ce dossier.

Consultez les références des éditeurs sur la [création de catalogues Claude Code](https://code.claude.com/docs/en/plugins/create-marketplace), le [format de plugin OpenAI](https://developers.openai.com/plugins/build/plugins) et les [serveurs MCP dans Codex](https://developers.openai.com/codex/mcp/).
