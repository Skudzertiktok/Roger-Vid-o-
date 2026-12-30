# Trois ans de ventes illisibles : demande un graphique à Claude (épisode 48)

**Le problème.** Ton logiciel de caisse ou ta boutique en ligne te donne un export de ventes : des centaines de
lignes de chiffres, impossible d'y voir clair. Claude peut lire le fichier, faire le graphique et te dire ce qui
compte (meilleur mois, mois creux, produits qui marchent).

## Avant de commencer

L'option « Code execution and file creation » (« Create and edit files » dans les nouveaux paramètres) doit être
active : Paramètres > Capacités. Elle est activée par défaut et disponible sur toutes les formules. Elle est
obligatoire pour envoyer un fichier Excel.

## Les deux gestes

1. **Envoie le fichier.** Clique sur **+** en bas à gauche de la zone de message, puis ajoute ton export de ventes
   (Excel .xlsx ou CSV).
2. **Demande le graphique.** « Fais un graphique des ventes par mois et dis-moi mon meilleur mois. » Claude analyse
   les données et te renvoie un graphique en image (PNG), ou un rapport Word ou PDF avec graphiques si tu le
   demandes.

## Le prompt à copier-coller

```
Voici l'export de mes ventes de [période]. Fais :
1. un graphique des ventes par mois ;
2. mes trois meilleurs mois et mes trois mois les plus faibles ;
3. mes cinq produits qui rapportent le plus.
Puis donne-moi trois conseils concrets pour mes commandes de stock.
```

## Précautions

- Vérifie un ou deux totaux toi-même (un mois que tu connais bien) avant de décider d'une grosse commande.
- Retire du fichier ce qui n'est pas utile (noms et coordonnées de clients, par exemple) avant de l'envoyer.

## Sources

- Aide Claude, créer et modifier des fichiers (analyse de CSV, graphiques) : https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude
- Aide Claude, envoyer des fichiers : https://support.claude.com/en/articles/8241126-what-kinds-of-documents-can-i-upload-to-claude-ai
