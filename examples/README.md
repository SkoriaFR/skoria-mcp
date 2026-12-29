# Deux sessions MCP à explorer hors ligne

Chaque fichier contient les échanges JSON-RPC entre un client de test, la passerelle et un serveur Skoria local isolé. Les dossiers sont fictifs. Pour examiner les exemples, il suffit de les ouvrir. Aucun compte, jeton ou serveur n’est nécessaire.

| Session | Avant la proposition | Après validation dans Skoria |
| --- | --- | --- |
| [Location meublée](lmnp.json) | Bien 1, 17 lignes, 3 180 € de charges hors amortissements | Entretien de 132 €, 18 lignes, 3 312 € de charges, version 2 |
| [Micro-entreprise](micro.json) | Janvier 2026, une recette de 1 200 € HT | Vente de 250 € HT, deux recettes, 1 450 € HT au total, version 3 |

Le mode de démonstration `SKORIA_MCP_DEMO` utilise un autre jeu de données et propose trois lectures. Les deux sessions ci-dessous illustrent aussi les propositions et les décisions du propriétaire dans la version locale.

## Lire les échanges

Un fichier regroupe douze étapes. Chaque étape contient un objet `request` et la `response` associée. Une notification ne reçoit aucune réponse, d’où la valeur `null`. Le champ facultatif `before` décrit une action du propriétaire dans Skoria entre deux échanges. Pour un client qui utilise le transport `stdio`, chaque message JSON-RPC tient sur une ligne. Seul le contenu de `request` part sur l’entrée standard.

| Identifiant JSON-RPC | Ce qu’il faut observer |
| --- | --- |
| 1, puis notification sans identifiant | Le client initialise la session et confirme la version du protocole. |
| 2 | `tools/list` décrit trois outils de lecture et, ici, le droit de proposer. Le schéma précise les catégories disponibles. |
| 3 à 5 | La synthèse, les contrôles et la ventilation décrivent la même version du dossier. Les montants sont en centimes d’euro. |
| 6 | `skoria_proposer` répond `pending`. L’ajout attend la décision du propriétaire. |
| 7 | La synthèse est identique à celle de l’étape 3. |
| 8 | Un second envoi identique est volontairement refusé. `result.isError` vaut `true` et le contenu est un message en clair. |
| 9 et 10 | Après la validation du propriétaire, les montants et la version changent. |
| 11 | Après révocation, même la liste des outils échoue avec `error.code` égal à `-32001`. |

## Vérifier les montants avec Node.js

Depuis la racine du dépôt, comparez la ventilation avant et après la validation de la dépense. La commande lit uniquement le fichier d’exemple.

```sh
node -e '
const session = require("./examples/lmnp.json")
for (const id of [5, 10]) {
  const { response } = session.find(step => step.request.id === id)
  if (response.error) throw Error(response.error.message)
  const { isError, content } = response.result
  if (isError) throw Error(content[0].text)
  const { version, breakdown } = JSON.parse(content[0].text)
  const { home, expenses, entries } = breakdown[0]
  console.log({ version, home, expenses, entries })
}'
```

Résultat attendu en centimes d’euro

```text
{ version: 1, home: 1, expenses: 318000, entries: 17 }
{ version: 2, home: 1, expenses: 331200, entries: 18 }
```

Dans une session locale, relevez la version et le bien ou la période dans la ventilation courante. Les références et numéros de version des exemples correspondent à leurs dossiers fictifs. Si une proposition est refusée, vérifiez aussi les propositions en attente avant tout nouvel envoi.
