# Claude a calculé ton prix trop vite : augmente l'effort de réflexion (épisode 54)

**Le problème.** Pour un calcul à plusieurs étapes (prix de revient, devis, planning), une réponse rapide peut
oublier une ligne : ici, la main-d'œuvre d'une pièce montée. Tu peux demander à Claude de réfléchir davantage avant
de répondre, avec le réglage d'effort.

## Les deux gestes

1. **Le menu du modèle.** Clique sur le **nom du modèle**, à côté du bouton d'envoi (sur mobile : le nom du modèle
   dans la zone de message).
2. **Monte l'effort.** Clique sur **« Effort »** et choisis un niveau plus élevé que le niveau par défaut (marqué
   « Default ») : Low, Medium, High, Extra high, Max selon le modèle. Sur certains modèles, il y a aussi un
   interrupteur « Thinking » ou « Extended » (réflexion étendue). Le changement vaut dès la réponse suivante.

## Le prompt à copier-coller

```
Calcule le prix de revient de [ton produit] pour [quantité].
Détaille chaque ligne : ingrédients ou matières, main-d'œuvre ([nombre] h à [taux] €/h),
énergie, emballage, puis ajoute une marge de [x] %.
Vérifie ton calcul à la fin et signale ce qui manque dans mes infos.
```

## Précautions

- Plus d'effort = réponse plus lente et limites d'utilisation consommées plus vite : garde-le pour les calculs qui
  comptent.
- Vérifie toujours les chiffres de base (quantités, taux horaire) : Claude calcule avec ce que tu lui donnes.
- Sur les formules Enterprise, l'administrateur peut avoir désactivé certains réglages.

## Sources

- Aide Claude, changer le modèle, l'effort et la réflexion : https://support.claude.com/en/articles/8664678
