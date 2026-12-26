# Tu calcules tes prix à la main : demande une calculette à Claude (épisode 40)

**Le problème.** Calculer chaque prix de vente à la main (prix d'achat, marge, TVA) prend du temps et on se
trompe. Claude peut te fabriquer une petite calculette sur mesure, directement dans la conversation (un
« artifact »).

## Avant de commencer

Les artifacts marchent sur toutes les formules, gratuite comprise. Dans les réglages de Claude, rubrique Capacités,
active l'exécution de code et la création de fichiers.

## Les deux gestes

1. **Demande-la.** « Crée-moi une calculette de prix : prix d'achat HT, marge en %, TVA, et le prix de vente TTC
   arrondi. » Claude la construit à côté de la conversation.
2. **Tape tes chiffres.** Elle calcule tout de suite. Exemple : 12 € d'achat, 40 % de marge, TVA 20 % → 16,80 € HT,
   soit 20,16 € TTC. Elle reste dans ta conversation : tu la rouvres quand tu veux.

## Le prompt à copier-coller

```
Crée-moi une calculette de prix de vente : prix d'achat HT, marge en % sur le prix d'achat,
taux de TVA (20 %, 10 % ou 5,5 %), et le prix de vente TTC arrondi au centime.
Ajoute un tableau où je peux coller plusieurs produits d'un coup.
```

## Précautions

- Vérifie la formule sur un ou deux produits que tu connais : marge sur le prix d'achat ou sur le prix de vente,
  ce n'est pas le même calcul.
- Le bon taux de TVA dépend de ce que tu vends : en cas de doute, demande à ton comptable.

## Sources

- Aide Claude, les artifacts : https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them
