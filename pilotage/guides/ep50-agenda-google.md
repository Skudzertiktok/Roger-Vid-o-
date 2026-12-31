# Deux clientes à la même heure : connecte ton agenda à Claude (épisode 50)

**Le problème.** Avec un agenda papier (ou trois agendas différents), les rendez-vous se chevauchent et les clientes
attendent. Si ton agenda est sur Google Agenda, tu peux le connecter à Claude : il voit tes vrais créneaux, te trouve
un trou libre et peut ajouter le rendez-vous, avec ton accord.

## Les deux gestes

1. **Connecte l'agenda.** Dans une conversation, clique sur **+** en bas à gauche, survole « Connectors »
   (Connecteurs), puis « Manage connectors ». Clique sur le **+** à côté de Connectors, choisis **Google Calendar**,
   puis « Connect » : connecte-toi avec ton compte Google et accepte l'accès. Ensuite, active-le dans la
   conversation (+, Connectors, interrupteur).
2. **Demande un créneau.** « Trouve-moi un créneau libre d'une heure jeudi après-midi », ou « Qu'est-ce que j'ai
   demain ? ». Claude lit tes événements. Pour créer, modifier ou supprimer un rendez-vous, il te demande ton accord
   avant chaque action (sauf si tu l'as réglé autrement).

## Le prompt à copier-coller

```
Regarde mon agenda de [jeudi / la semaine prochaine].
Trouve trois créneaux libres de [durée] pour [type de rendez-vous], hors pause déjeuner.
Signale-moi aussi les rendez-vous qui se chevauchent. N'ajoute rien sans me demander.
```

## Précautions

- Disponible pour tous sur Claude (web et application ordinateur). Sur Team et Enterprise, l'administrateur doit
  d'abord l'activer.
- Relis toujours l'heure et le nom avant de valider un rendez-vous ajouté par Claude.
- Pour déconnecter : claude.ai/customize/connectors, puis « Disconnect ».

## Sources

- Aide Claude, utiliser les connecteurs : https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities
- Aide Claude, connecteurs Google Workspace (Gmail, Agenda, Drive) : https://support.claude.com/en/articles/10166901-use-google-workspace-connectors
