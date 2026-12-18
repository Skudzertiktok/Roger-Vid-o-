# Ton site affiche encore tes anciens prix (épisode 29)

**Le problème.** Pour aller plus vite, ton site sert à tes visiteurs des copies toutes prêtes de tes pages : le
cache. Tu as changé un prix, mais la copie date d'avant. Toi, connecté, tu ne la vois pas (c'est le cas avec
WP Rocket) ; tes clients, si.

## Les trois gestes

1. **Voir comme un client.** Ouvre une fenêtre de navigation privée (Chrome : Ctrl + Maj + N, Cmd + Maj + N sur Mac),
   puis ta page produit : tu la vois comme tes clients.
2. **Vider le cache.** Dans WordPress, ton extension de cache a un bouton dans la barre noire du haut : WP Rocket →
   « Vider et précharger le cache », LiteSpeed Cache → « Purge All ». Ailleurs, cherche « Vider » ou « Purger ».
   D'habitude, l'extension refait sa copie quand tu enregistres une page : si l'ancien prix reste, une autre copie
   traîne plus loin.
3. **La copie de la copie.** Site derrière Cloudflare : ton domaine → *Caching → Configuration → Purge Cache*, puis
   « Custom Purge » avec l'adresse de la page (plutôt que « Purge Everything »). Hébergeur avec son propre cache :
   cherche « cache » dans ton espace client. Puis revérifie en navigation privée.

## Le prompt à copier-coller

```
Mon site [adresse] est fait avec [WordPress + WooCommerce / autre].
J'ai changé le prix de [produit] : [ancien prix] → [nouveau prix].
En navigation privée, la page [adresse] affiche encore [ancien prix].
Extension de cache : [nom ou « je ne sais pas »]. Hébergeur : [nom]. Cloudflare : [oui / non / je ne sais pas].
Guide-moi une étape à la fois pour trouver et vider chaque copie qui garde l'ancien prix,
puis pour vérifier comme un client. Dis-moi aussi comment éviter que ça recommence.
```

## Précautions

- Vider le cache n'efface ni tes pages ni tes commandes : les copies se refont toutes seules. Juste après, le site peut
  ralentir un peu.
- WooCommerce : le panier, la commande et « Mon compte » ne doivent jamais être mis en cache (la plupart des
  extensions les excluent déjà).

## Sources

- Chrome, navigation privée : https://support.google.com/chrome/answer/95464?hl=fr
- WP Rocket : https://docs.wp-rocket.me/article/882-why-is-wp-rocket-not-working (connecté),
  https://docs.wp-rocket.me/article/53-clear-cache (vider), https://docs.wp-rocket.me/article/78-how-often-is-the-cache-updated
- LiteSpeed Cache, Toolbox : https://docs.litespeedtech.com/lscache/lscwp/toolbox/
- Cloudflare, purge du cache : https://developers.cloudflare.com/cache/how-to/purge-cache/
- WooCommerce, cache : https://developer.woocommerce.com/docs/how-to-configure-caching-plugins-for-woocommerce/

Vérifié le 18/12/2026 par recherche web (docs.wp-rocket.me, bloqué par le réseau, n'a pas pu être ouvert).
