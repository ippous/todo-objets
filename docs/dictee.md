# Dictée dans les champs

[← Retour au README](../README.md)

Toutes les zones de **texte libre** acceptent la dictée : noms d'objets, titres de tâches, descriptions (éditeur riche), emplacement, tags, sous-tâches, légendes de photos, descriptions de liens et de documents, etc.

## Utilisation

1. Toucher le champ : un petit **micro** apparaît au-dessus de son coin droit.
2. Toucher le micro et parler. Le texte entendu s'affiche sous le micro pendant l'écoute ; l'écoute s'arrête seule au silence (ou toucher à nouveau le micro pour terminer).
3. Le texte est inséré **à l'emplacement du curseur**, comme s'il avait été tapé : espace ajoutée si besoin, majuscule en début de champ ou de phrase. **Ctrl+Z** l'annule ; **Échap** pendant l'écoute abandonne sans rien insérer.

## Champs sans micro

- champs à forme imposée : nombres (heures, euros), dates, heures, adresses web et e-mail, mots de passe ;
- champs techniques marqués `spellCheck={false}` (décalages des rappels, nom et code des commandes, modèle d'IA…) ;
- le champ de l'assistant, qui a son propre micro.

Pour retirer le micro d'un autre champ : attribut `data-no-dictation` sur le champ ou un de ses parents.

## Fonctionnement

- Composant `src/components/field-dictation.tsx`, monté une fois dans la mise en page de l'appli : il suit le focus et place le bouton (dans la fenêtre modale si le champ est dans un `<dialog>`).
- Reconnaissance vocale du navigateur (API Web Speech, via `useDictation` de `src/lib/voice.ts`), comme pour l'assistant. Rien ne passe par le serveur de Carnet ; Chrome envoie l'audio au service de Google.
- Règles (champs éligibles, espace et majuscule) : `src/lib/dictation-text.ts`.
- Navigateurs sans reconnaissance vocale (Firefox) : pas de micro.
