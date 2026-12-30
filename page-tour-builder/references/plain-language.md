# Plain language for tour copy (French and English)

The reader may read word by word, may not know technical terms, and is often on a phone. Write so that someone who reads with difficulty can still follow, while a fluent reader finishes in two seconds. Light, never childish.

## Contents
1. Hard limits
2. Writing rules
3. Everyday words (replace table)
4. Buttons and recurring labels
5. Before / after examples
6. French specifics
7. English specifics
8. Optional spoken version
9. Self-test
10. Adding another language

## 1. Hard limits

These are checked by `scripts/check_tour.py`.

| Element | Limit |
|---|---|
| Sentence | 12 words or fewer (warning above 12, error above 18) |
| Step body | 2 sentences, about 20 words total (warning above 22, error above 35) |
| Step title | 5 words or fewer (warning above 5) |
| Button label | 1-2 words |
| Ideas per sentence | 1 |

## 2. Writing rules

1. **Verb first for instructions.** "{tap} ici pour ajouter un client." / "{tap} here to add a client."
2. **Use the `{tap}` token** instead of "click" or "touch". The runtime inserts "Touchez/Tap" on touch screens and "Cliquez/Click" with a mouse.
3. **One idea per sentence.** If you wrote "and", "et", "qui", "que", "dont", "which", "so that", split it.
4. **Active and positive.** "Vous voyez vos clients ici." not "Les clients sont affichés ici." And "Gardez ce bouton" rather than "N'oubliez pas de ne pas…".
5. **Common, concrete words.** Name things as the user names them (their words, as they appear on screen), not the developer's.
6. **Name the control exactly as it is written on screen**, in quotes if it is a label: Touchez « Nouveau client ».
7. **Say what they get**, not what the thing is. "Retrouvez un client en 2 secondes." beats "Ceci est la barre de recherche."
8. **Digits for numbers** ("3 clients", "2 secondes"). Same date and money format as the app.
9. **No idioms, jokes, sarcasm, abbreviations, or acronyms.** If an acronym is the product's own word, explain it once.
10. **Normal capitalisation.** No ALL CAPS sentences, no exclamation chains. At most one "!" in the whole tour, on the last step.
11. **Same word for the same thing everywhere.** Do not alternate "client", "contact", "customer".
12. **Short title as a label**, not a sentence: "Ajouter", "Chercher", "Aide".
13. **Plain text only.** No HTML, no markdown. Emoji are allowed as the step icon.

## 3. Everyday words

Prefer the right-hand column. This list is a start; apply the same idea to any similar word.

| Avoid (FR) | Prefer (FR) | Avoid (EN) | Prefer (EN) |
|---|---|---|---|
| paramètres / configuration | réglages | settings / configure | settings / set up |
| interface | écran / page | interface | screen / page |
| fonctionnalité | outil / ce que vous pouvez faire | functionality / feature | tool / what you can do |
| naviguer | aller | navigate | go |
| authentification / se connecter | entrer / ouvrir votre compte | authenticate / log in | sign in |
| synchroniser | mettre à jour | sync | update |
| supprimer définitivement | effacer | permanently delete | delete (and say it cannot be undone) |
| cliquer sur l'icône | {tap} le bouton | click the icon | {tap} the button |
| tableau de bord | page d'accueil | dashboard | home page |
| notification | message | notification | message / alert |
| exporter | télécharger / enregistrer | export | download / save |
| valider | enregistrer / confirmer | submit / validate | save / confirm |
| menu déroulant | liste | dropdown | list |
| onglet | partie / page | tab | section |
| saisir | écrire | enter / input | type / write |
| sélectionner | choisir | select | choose |
| facultatif | pas obligatoire | optional | not required |

## 4. Buttons and recurring labels

| Role | FR | EN |
|---|---|---|
| Next | Suivant | Next |
| Back | Retour | Back |
| Skip | Passer | Skip |
| Finish | Terminé | Done |
| Close | Fermer | Close |
| Later | Plus tard | Later |
| Help | Aide | Help |
| Listen | Écouter | Listen |
| Progress | Étape 2 sur 4 | Step 2 of 4 |
| Start tour | Voir la visite | Take the tour |

## 5. Before / after

**FR 1**
- Avant : « Utilisez la barre de recherche pour filtrer rapidement la liste des clients selon vos critères. »
- Après : « Tapez un nom ici. Vous retrouvez le client tout de suite. »

**FR 2**
- Avant : « Cette fonctionnalité vous permet de générer et d'exporter vos factures au format PDF. »
- Après : « {tap} ici pour télécharger la facture. »

**FR 3**
- Avant : « Les paramètres de votre compte sont accessibles depuis le menu. »
- Après : « Vos réglages sont ici. »

**EN 1**
- Before: "Utilize the search bar to quickly filter the client list according to your criteria."
- After: "Type a name here. You find the client right away."

**EN 2**
- Before: "This feature lets you generate and export invoices in PDF format."
- After: "{tap} here to download the invoice."

**EN 3**
- Before: "Account settings can be accessed via the navigation menu."
- After: "Your settings are here."

**Welcome step**
- FR : titre « Bienvenue », texte « Voici une visite de 1 minute. Vous apprenez l'essentiel. »
- EN: title "Welcome", text "This is a 1-minute tour. You will learn the basics."

**Last step**
- FR : titre « C'est prêt », texte « Ajoutez votre premier client. {tap} « Aide » pour revoir la visite. »
- EN: title "You are ready", text "Add your first client. {tap} "Help" to see this again."

## 6. French specifics

- Default to **vous** for business software unless the user chose **tu** in Phase 2. Stay consistent.
- Use the imperative for actions (« Touchez », « Tapez », « Choisissez »), present tense for descriptions. Avoid subjunctive and passé simple.
- Avoid « qui, que, dont » chains and inversions. Two short sentences beat one subordinate clause.
- Use « et » sparingly; avoid « afin de », « permettre de », « effectuer », « procéder à ».
- Use the French typographic space before « ? » « ! » « : » if the project does so elsewhere; otherwise keep it simple and consistent.
- Gender-neutral wording where easy (« votre compte », « la personne »), without clumsy dotted forms.

## 7. English specifics

- Use "you", never "the user". Contractions are fine in friendly tone ("you're") but are not needed; avoid them when the audience may be reading English as a second language.
- Avoid phrasal verbs and idioms ("set up", "drill down", "get started with" are borderline; use "start", "open", "add").
- Prefer "start", "use", "show" over "initiate", "utilize", "display".
- Keep word order simple: subject, verb, object.

## 8. Optional spoken version

If the user wants a Listen button, the runtime uses the browser's built-in speech (`speechSynthesis`). Notes:
- Voices depend on the device and may be missing or poor for some languages, so never rely on it alone.
- Because the text is already short and plain, it reads well aloud. Avoid symbols and emoji inside the sentence text.
- Keep it off by default and let the user decide in Phase 2.

## 9. Self-test

Before finishing the copy:
1. Read each step aloud. If you run out of breath, split it.
2. Cover the highlighted control: does the text still tell you what to do? It should.
3. Could a 12-year-old do the action after reading it once?
4. Is every word one you would use talking to a neighbour?
5. Do the French and English say the same thing, each in its natural phrasing?
6. Run `scripts/check_tour.py`.
7. If possible, have one real user from the audience read the steps and say what each one means.

## 10. Adding another language

Add its code to `languages` in the spec and one entry per text field and UI label. Have a fluent reader review it, since idiom and politeness rules differ. The runtime and checker handle any number of languages; text direction for right-to-left languages needs `dir="rtl"` on the document.
