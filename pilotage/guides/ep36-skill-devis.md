# Tu réexpliques ton devis à chaque fois : une skill Claude (épisode 36)

**Le problème.** À chaque devis, tu redonnes les mêmes consignes : logo, TVA, acompte, durée de validité, mentions.
Une skill garde ces règles une fois pour toutes : Claude l'applique tout seul dès que tu demandes un devis.

## Avant de commencer

Les skills marchent sur toutes les formules, gratuite comprise, mais il faut activer l'exécution de code : dans les
réglages de Claude, rubrique Capacités, active la création et la modification de fichiers.

## Les deux gestes

1. **Créer la skill en conversation.** Demande : « Crée une skill pour mes devis », puis donne ton modèle (un ancien
   devis sans les données du client) et tes règles. Claude prépare la skill et te pose les questions qui manquent.
2. **L'ajouter à tes skills.** Enregistre-la dans la rubrique Skills de tes réglages (selon la version : Personnaliser
   → Skills, ou Capacités → Skills) et vérifie qu'elle est activée. Ensuite, demande simplement « Fais un devis
   pour… » : Claude s'en sert.

## Le prompt à copier-coller

```
Crée une skill pour mes devis.
Mon entreprise : [nom, activité, SIRET, adresse]. Mes règles : [TVA, acompte, durée de validité, délai,
mentions de mon métier]. Mise en page : [logo en haut, tableau des prestations, total TTC].
Pose-moi les questions qui manquent avant de l'écrire.
```

## Précautions

- Les mentions obligatoires d'un devis dépendent de ton métier : fais-les vérifier (expert-comptable, chambre de
  métiers).
- Pas de données de clients dans la skill : seulement tes règles et ton modèle.
- Une skill que tu ajoutes reste privée à ton compte.

## Sources

- Aide Claude, utiliser les skills : https://support.claude.com/en/articles/12512180-use-skills-in-claude
- Aide Claude, créer une skill en conversation : https://support.claude.com/en/articles/12599426-how-to-create-a-skill-with-claude-through-conversation
- Aide Claude, créer des skills personnalisées : https://support.claude.com/en/articles/12512198-how-to-create-custom-skills
