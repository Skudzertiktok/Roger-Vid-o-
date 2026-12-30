# Ton planning est sur une nappe : demande le fichier Excel à Claude (épisode 49)

**Le problème.** Le planning du personnel griffonné sur un coin de papier, raturé, avec un café renversé dessus :
personne ne sait qui travaille quand. Claude peut fabriquer un vrai fichier Excel, propre, que tu télécharges et
que tu envoies à l'équipe.

## Avant de commencer

L'option « Code execution and file creation » (« Create and edit files » dans les nouveaux paramètres) doit être
active : Paramètres > Capacités. Elle est activée par défaut et disponible sur toutes les formules.

## Les deux gestes

1. **Demande le fichier.** « Crée le planning de la semaine en Excel : Inès, Tom et Sam, du lundi au dimanche, de
   9 h à 17 h, fermé le dimanche. » Donne les vraies infos (prénoms, horaires, contraintes) : Claude les met en
   tableau.
2. **Télécharge-le.** Claude fabrique le fichier .xlsx dans la conversation : clique dessus pour le télécharger (sur
   mobile, « Download »), ouvre-le, puis envoie-le à l'équipe. Tu peux aussi l'enregistrer dans Google Drive.

## Le prompt à copier-coller

```
Crée le planning du personnel de [ta boutique] pour la semaine du [date], en fichier Excel.
Équipe : [prénoms et contrats : 35 h, mi-temps…]. Horaires d'ouverture : [jours et heures].
Contraintes : [congés, indisponibilités]. Ajoute une colonne avec le total d'heures par personne.
```

## Précautions

- Vérifie le total d'heures de chacun avant d'envoyer le planning : Claude peut se tromper.
- Claude sait aussi créer des documents Word (.docx), des présentations PowerPoint (.pptx) et des PDF.
- Fichiers de 30 Mo au plus.

## Sources

- Aide Claude, créer et modifier des fichiers : https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude
