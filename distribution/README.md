# Essayer Skoria sans créer de dossier

Le fichier `skoria-demo.mcpb` fournit deux jeux de données fictives. L’extension fonctionne en lecture seule avec un client qui sait ouvrir les [bundles MCPB](https://github.com/modelcontextprotocol/mcpb) de type Node.js. Elle n’installe ni les plugins Claude Code et Codex, ni le service Skoria. Aucun compte ni jeton ne sont nécessaires. Le client doit fournir Node.js ou pouvoir le lancer. Les versions visées sont 22 et 24.

1. Dans les [releases de Skoria](https://github.com/SkoriaFR/skoria-mcp/releases), téléchargez `skoria-demo.mcpb`. Sous macOS ou Linux, comparez le résultat de `shasum -a 256 skoria-demo.mcpb` au champ `packages[0].fileSha256` du fichier `server.json` de la même version.
2. Ouvrez le fichier depuis votre client compatible avec les extensions locales. Le paquet est non signé. Vérifiez son origine et respectez les restrictions de votre organisation.
3. Gardez `lmnp` comme dossier fictif. Demandez « Ventile les recettes par bien en euros et donne leur total. » Le résultat attendu est de 8 400 € et 6 000 €, soit 14 400 €.
4. Dans les réglages de l’extension, saisissez `micro`, redémarrez le serveur et demandez « Quelle période est verrouillée ? » La réponse attendue est janvier 2026.

Le lanceur ignore tout jeton, port et point d’accès hérités et impose la démo. Il ne permet pas d’accéder à vos comptes. Les outils exposés sont `skoria_resume`, `skoria_ventilation` et `skoria_controles`. Pour travailler sur un dossier autorisé, suivez la [documentation de la passerelle](https://skoriafr.github.io/skoria-mcp/).

## Construire et vérifier le paquet

Depuis la racine du dépôt, utilisez Python 3.9 ou plus récent et Node.js. Les fichiers de sortie se trouvent par défaut dans un dossier voisin du dépôt. Le script teste les deux profils à partir du contenu de l’archive, vérifie les trois lectures et le refus d’une proposition.

```sh
python3 distribution/build.py --output ../skoria-release
```

Avec les outils officiels [MCPB](https://github.com/modelcontextprotocol/mcpb) et [MCP Registry Publisher](https://modelcontextprotocol.io/registry/quickstart), vous pouvez aussi vérifier les métadonnées sans les publier.

```sh
mcpb unpack ../skoria-release/skoria-demo.mcpb ../skoria-verification
mcpb validate ../skoria-verification/manifest.json
mcp-publisher validate ../skoria-release/server.json
```

Le fichier `server.json` décrit le paquet pour le [registre MCP](https://modelcontextprotocol.io/registry/package-types). La préparation de ce fichier ne crée aucune entrée dans le registre. La version du manifeste doit correspondre à celle de la passerelle et au tag GitHub `v<version>`. Joignez les deux fichiers produits au même tag. Ne modifiez plus le paquet après le calcul de l’empreinte.
