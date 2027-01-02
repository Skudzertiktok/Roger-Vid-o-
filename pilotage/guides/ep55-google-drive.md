# Tes tarifs sont perdus dans 812 fichiers : connecte Google Drive à Claude (épisode 55)

**Le problème.** Dans un Google Drive plein de « Document sans titre », retrouver le bon fichier (tarifs, contrat,
liste de fournisseurs) prend un temps fou. Connecte ton Drive à Claude : il cherche le document, le lit et te répond
directement.

## Les deux gestes

1. **Connecte le Drive.** Dans une conversation, clique sur **+** en bas à gauche, survole « Connectors »
   (Connecteurs), puis « Manage connectors ». Clique sur le **+** à côté de Connectors, choisis **Google Drive**,
   puis « Connect », et connecte-toi avec ton compte Google. Active-le ensuite dans la conversation (+, Connectors,
   interrupteur).
2. **Demande le document.** « Trouve mes tarifs 2026 dans mon Drive et donne-moi le prix du bouquet moyen. » Claude
   cherche et lit tes Google Docs, et sait aussi lire Sheets, Slides, PDF et fichiers Office. Pour partager,
   déplacer ou mettre à la corbeille un fichier, il te demande ton accord.

## Le prompt à copier-coller

```
Cherche dans mon Google Drive le document [tarifs / contrat / liste de fournisseurs] de [année].
Donne-moi son nom exact, sa date, et [l'information précise dont j'ai besoin].
Si tu trouves plusieurs versions, dis-moi laquelle est la plus récente.
```

## Précautions

- Disponible pour tous sur Claude (web et application ordinateur). Sur Team et Enterprise, l'administrateur doit
  d'abord l'activer.
- Claude lit le texte des fichiers, pas les images collées dedans.
- Profites-en pour renommer tes fichiers importants : tu les retrouveras aussi sans Claude.
- Pour déconnecter : claude.ai/customize/connectors, puis « Disconnect ».

## Sources

- Aide Claude, connecteurs Google Workspace (Gmail, Agenda, Drive) : https://support.claude.com/en/articles/10166901-use-google-workspace-connectors
- Aide Claude, utiliser les connecteurs : https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities
