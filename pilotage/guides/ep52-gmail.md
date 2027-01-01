# 312 mails non lus après les fêtes : connecte Gmail à Claude (épisode 52)

**Le problème.** Au retour de congés, la boîte mail déborde : promos, newsletters, et quelque part une facture à
payer ou un client qui attend. Si ta boîte est sur Gmail, tu peux la connecter à Claude : il cherche, lit et te
résume ce qui compte.

## Les deux gestes

1. **Connecte Gmail.** Dans une conversation, clique sur **+** en bas à gauche, survole « Connectors »
   (Connecteurs), puis « Manage connectors ». Clique sur le **+** à côté de Connectors, choisis **Gmail**, puis
   « Connect », et connecte-toi avec ton compte Google. Active-le ensuite dans la conversation (+, Connectors,
   interrupteur).
2. **Demande l'essentiel.** « Liste les mails importants reçus depuis le 20 décembre : factures, clients, banque.
   Pour chacun, une ligne et ce que je dois faire. » Claude peut aussi préparer des brouillons de réponse. Pour
   envoyer, répondre ou transférer, il te demande ton accord à chaque fois (sauf si tu l'as réglé autrement).

## Le prompt à copier-coller

```
Cherche dans ma boîte Gmail les mails reçus depuis le [date] qui demandent une action :
factures, clients, fournisseurs, banque, administration.
Fais-moi une liste courte : expéditeur, sujet, ce que je dois faire, et pour quand.
Ignore les promotions et les newsletters. N'envoie rien sans me demander.
```

## Précautions

- Disponible pour tous sur Claude (web et application ordinateur). Sur Team et Enterprise, l'administrateur doit
  d'abord l'activer.
- Relis toujours un brouillon avant d'accepter qu'il parte.
- Claude ne peut pas ouvrir une pièce jointe de plus de 12 Mo environ.
- Pour déconnecter : claude.ai/customize/connectors, puis « Disconnect ».

## Sources

- Aide Claude, connecteurs Google Workspace (Gmail, Agenda, Drive) : https://support.claude.com/en/articles/10166901-use-google-workspace-connectors
- Aide Claude, utiliser les connecteurs : https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities
