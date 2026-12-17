# Dans Google, ta boutique s'appelle « Accueil » (épisode 26)

**Le problème.** Dans les résultats de Google, la ligne bleue cliquable vient surtout de la balise `<title>` de ta
page. Si elle dit « Accueil », « Page 2 » ou « Sans titre », personne ne sait ce que tu vends : on clique sur le voisin.

## Les trois gestes

1. **Le constat.** Dans Google, tape `site:tonsite.fr` (ton adresse, sans espace après les deux-points). Chaque
   résultat est une page de ton site : note celles dont le titre est vague, en double ou vide.
2. **Un titre par page.** Pour chaque page : ce que tu vends, la ville, puis ton nom. Court et différent pour chaque
   page, par exemple « Réparation vélo à Lyon · Léo Cycles ». Pas de liste de mots-clés.
   - WordPress : avec une extension SEO (Yoast, Rank Math…), champ « Titre SEO » sous chaque page ; sans extension,
     *Réglages → Général → Titre du site* pour le nom.
   - Shopify : *Boutique en ligne → Préférences* pour l'accueil, puis « Aperçu sur les moteurs de recherche » sur
     chaque produit ou page.
   - Wix, Squarespace : réglages SEO de chaque page.
3. **Prévenir Google.** Dans la Search Console, colle l'adresse de la page dans la barre « Inspecter », puis
   « Demander une indexation ». Compte quelques jours, parfois plus : Google repassera, sans garantie de date.

Google peut encore choisir un autre texte que ton titre, mais un titre clair est ce qu'il reprend le plus souvent.

## Le prompt à copier-coller

```
Voici la liste des pages de mon site [adresse], avec leur titre actuel :
[colle ici les titres vus avec site:tonsite.fr]
Mon activité : [ce que tu vends], à [ville], nom : [nom de la boutique].
Propose un titre court et différent pour chaque page (ce que je vends, la ville, puis le nom), sans liste de
mots-clés, puis explique-moi où le changer sur [WordPress / Shopify / Wix / autre].
```

## Précautions

- Ne change pas l'adresse (URL) des pages en même temps : seulement leur titre.
- Un titre par page, jamais le même partout.

## Sources

- Google Search Central, « Influencer les liens de titre » : https://developers.google.com/search/docs/appearance/title-link
- Google Search Central, guide de démarrage SEO : https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Aide Search Console, outil d'inspection d'URL : https://support.google.com/webmasters/answer/9012289
