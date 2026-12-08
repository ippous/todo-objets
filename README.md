# Carnet

Carnet est une application web personnelle, multi-utilisateurs, pour gérer des **tâches rattachées à des objets**. Les objets sont classés en **arborescences** sans limite de profondeur : propriété › bâtiment › pièce, véhicule › moteur, projet… Elle s'utilise au téléphone comme sur PC.

| Environnement | Adresse | Branche |
|---|---|---|
| Production | https://todo.jaume-eric.com | `main` |
| Dev | https://dev.todo.jaume-eric.com (protégé par Vercel) | `develop` |

## Fonctionnalités en bref

| Domaine | Ce qu'on peut faire | Détail |
|---|---|---|
| Arbre des objets | plusieurs racines, profondeur illimitée, déplacer (menu ou glisser-déposer), supprimer, cumuls par branche | [docs/arbre-et-objets.md](docs/arbre-et-objets.md) |
| Tâches | valeur (€) et durée (h) estimées/réalisées, ratio €/h, priorité, statut, échéance, récurrence, responsable, catégorie, tags ; vue arbre et liste filtrable | [docs/taches.md](docs/taches.md) |
| Échéances et rappels | échéance au jour ou à l'heure ; schémas de rappel (J-10 / J-1 / H-3 / M-10…) gérés par les admins et choisis sur chaque tâche ; envoi par e-mail et notification sur téléphone / PC | [docs/rappels.md](docs/rappels.md) |
| Gestion de projet | tâches enchaînées (« attend »), état bloquée / prête et notification, date de début, vue Gantt (jours, semaines, mois ; liste chronologique sur mobile), avancement et fin prévue sur la fiche d'un objet | [docs/gestion-de-projet.md](docs/gestion-de-projet.md) |
| Ajout en lot | créer n objets ou n tâches d'un coup, avec réglages communs | [docs/ajout-en-lot.md](docs/ajout-en-lot.md) |
| Photos | photos sur les objets et les tâches, avec une description, une vignette par élément | [docs/photos.md](docs/photos.md) |
| Documents et liens | factures, garanties, modes d'emploi… classés par type, avec une description et une visionneuse intégrée ; liens web avec description | [docs/documents-et-liens.md](docs/documents-et-liens.md) |
| Types | listes modifiables des types d'objets et de documents, suppression bloquée tant qu'ils sont utilisés | [docs/types.md](docs/types.md) |
| Assistant (chat) | bulle sur toutes les pages (ou plein écran) pour discuter avec Claude ou ChatGPT, qui connaît la page affichée et lit les images et documents joints ou collés : il cherche, lit et modifie objets et tâches avec les outils MCP, avec tes droits | [docs/assistant.md](docs/assistant.md) |
| Assistants IA (MCP) | serveur MCP pour Claude, ChatGPT, Cursor… : lecture de l'arbre, des objets, des tâches, des photos et des documents ; sur autorisation, création / modification de tâches, sous-tâches, objets, liens, photos, documents et types ; sur autorisation à part, suppressions ; connexion OAuth ou jeton personnel | [docs/mcp.md](docs/mcp.md) |
| Extension Chrome | ajouter à une tâche ou un objet (trouvé par son nom ou dans l'arborescence) la page courante en lien, une photo (capture, clic droit sur une image, coller, glisser, fichier) ou un document (fichier, page courante, clic droit sur un lien), avec une description ; créer une tâche (titre, description, objet) ou un objet (nom, description, parent choisi dans l'arborescence), puis basculer dessus pour y ajouter liens, photos, documents | [docs/extension-chrome.md](docs/extension-chrome.md) |
| Dictée | micro sur toutes les zones de texte libre (noms, titres, descriptions…), texte inséré au curseur | [docs/dictee.md](docs/dictee.md) |
| Journal des actions | qui a fait quoi, quand, et depuis où (interface, MCP / extension Chrome) sur les objets et les tâches ; historique sur chaque fiche et page Journal | [docs/journal.md](docs/journal.md) |
| Utilisateurs et accès | connexion Google, liste d'adresses autorisées, rôles | [docs/utilisateurs-et-acces.md](docs/utilisateurs-et-acces.md) |

## Pour les développeurs

- [docs/architecture.md](docs/architecture.md) : stack, modèle de données, organisation du code, sécurité.
- [docs/environnements-et-deploiement.md](docs/environnements-et-deploiement.md) : Vercel, Neon, Blob, domaines, variables, Google OAuth, migrations.
- [docs/tests.md](docs/tests.md) : tests unitaires, e2e, nettoyage des données de test.

```bash
cp .env.example .env.local   # puis renseigner les valeurs
npm install
npm run db:migrate           # migrations + arbre de départ si la base est vide
npm run dev
```
