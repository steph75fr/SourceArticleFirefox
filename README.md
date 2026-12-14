# SourceArticleFirefox

Version : 0.1.3

Extension Manifest V3 compatible Google Chrome et Mozilla Firefox.

## Nouveautés 0.1.3

- Réutilisation de la fenêtre ouverte : un clic sur l'icône depuis une autre page actualise le titre, le domaine et l'URL complète.
- Icône **Enregistrer** : création ou ajout dans un document Word PagesWebVisitees.docx.
- Pour ajouter une entrée : sélectionner le document existant, puis choisir le même nom et le même dossier dans la boîte d'enregistrement et confirmer le remplacement de la version précédente. Fermer Word avant de remplacer le fichier.
- Pour la première entrée : créer un nouveau fichier.
- Le navigateur impose la sélection du document existant et la confirmation de l'enregistrement. Aucun accès silencieux à C:/Users/nom/Downloads. Le dossier proposé dépend des réglages du navigateur.
- La fenêtre conserve l'entrée affichée jusqu'au prochain clic sur l'icône. Aucune sauvegarde automatique.
- DOCX standard non chiffré, non signé, 25 Mo maximum. Les entrées précédentes sont conservées. Garder une copie de sauvegarde d'un document important.
- Aucune bibliothèque externe ni requête réseau. Le traitement est local.

## Nouveautés 0.1.2 (historique)

- Fenêtre indépendante : elle reste ouverte après un clic ailleurs.
- Le bouton **Fermer** ferme uniquement cette fenêtre.
- La fenêtre peut passer derrière une autre fenêtre ; elle n'est pas forcée au premier plan.
- Le titre et le domaine correspondent à l'onglet depuis lequel l'extension a été ouverte, au moment de la lecture initiale.
- Un nouveau clic sur l'icône peut ouvrir une nouvelle fenêtre.

## Nouveautés 0.1.1

- Icône personnalisée : document blanc sur fond bleu avec repère turquoise.
- Bouton **Fermer** pour fermer la fenêtre de l’extension sans fermer l’onglet.

## Objectif

Afficher le titre de l'onglet actif et son nom de domaine (hostname) sur les pages HTTP et HTTPS. Le titre de l'onglet n'est pas nécessairement celui de l'article.

## Confidentialité et permissions

La permission `activeTab`, donne temporairement accès au titre et à l'URL de l'onglet actif lorsque l'utilisateur sollicite l'extension. Elle évite un accès permanent à tous les sites visités.

La permission `downloads` permet d'ouvrir la boîte d'enregistrement du DOCX et de suivre son téléchargement local. Aucun stockage interne persistant, cookie, consultation d'historique, appel réseau, serveur externe, bibliothèque externe ni injection de script dans les pages. Les valeurs sont affichées en texte brut avec `textContent`. L'URL complète peut contenir des paramètres sensibles : seules les pages explicitement enregistrées sont ajoutées au fichier Word.

## Fichiers

- `manifest.json` : configuration Manifest V3.
- `popup.html` : interface.
- `popup.js` : affichage et export.
- `docx.js` : création et ajout au document Word local.
- `background.js` : ouverture de la fenêtre indépendante.
- `README.md` : documentation.
- `icons/` : icônes PNG (16, 32, 48 et 128 pixels).

## Télécharger

1. Ouvrir https://github.com/steph75fr/SourceArticleFirefox
2. Cliquer sur **Code**, puis **Download ZIP**.
3. Décompresser entièrement le ZIP.
4. Repérer le dossier contenant directement `manifest.json`. Conserver ce dossier pendant l'utilisation.

## Chrome

1. Ouvrir `chrome://extensions`.
2. Activer le **Mode développeur**.
3. Cliquer sur **Charger l'extension non empaquetée**.
4. Sélectionner le dossier contenant `manifest.json`.
5. Ouvrir une page HTTP ou HTTPS et cliquer sur SourceArticleFirefox dans le menu Extensions. Épingler l'extension si souhaité.

Pour retirer le module : ouvrir `chrome://extensions`, repérer SourceArticleFirefox, cliquer sur **Supprimer** et confirmer.

## Firefox

1. Ouvrir `about:debugging`.
2. Cliquer sur **Ce Firefox**.
3. Cliquer sur **Charger un module complémentaire temporaire**.
4. Sélectionner le fichier `manifest.json` du dossier décompressé.
5. Ouvrir une page HTTP ou HTTPS et cliquer sur SourceArticleFirefox dans le menu Extensions.

L'installation est temporaire : le module est retiré au redémarrage de Firefox. Il faut alors le charger de nouveau.

Pour retirer le module : ouvrir `about:debugging`, choisir **Ce Firefox**, puis **Supprimer** à côté de SourceArticleFirefox.

## Quatre essais fonctionnels

Effectuer les quatre essais dans Chrome et Firefox.

1. **Page HTTPS classique** : ouvrir https://example.com/ . Le titre de l'onglet et le domaine `example.com` doivent apparaître.
2. **Adresse avec paramètres** : ouvrir https://example.com/?test=123#section . Le domaine doit rester `example.com`, sans protocole, port, chemin, paramètres ni fragment.
3. **Titre vide** : utiliser une page HTTP ou HTTPS sans titre ou avec un élément HTML title vide. Si le navigateur renvoie un titre vide, le module affiche « Titre indisponible » et le domaine. Certains navigateurs renvoient une adresse comme titre de remplacement ; celle-ci sera alors affichée.
4. **Page interne** : ouvrir `chrome://settings` dans Chrome ou `about:preferences` dans Firefox. Si le navigateur permet d'ouvrir la fenêtre du module, les champs doivent indiquer « Titre indisponible », « Domaine indisponible » et un message invitant à ouvrir une page HTTP ou HTTPS.

## Vérifications de la version 0.1.3

1. Ouvrir une page, cliquer sur l'icône, puis recommencer sur une deuxième page : la même fenêtre affiche la nouvelle URL complète.
2. Enregistrer un nouveau DOCX et vérifier son contenu dans Word.
3. Depuis une autre page, choisir Ajouter à un fichier existant, sélectionner le premier DOCX, enregistrer sous le même nom et confirmer le remplacement. Vérifier les deux entrées.

## Vérifications de la version 0.1.2

Ouvrir l'extension, cliquer dans la page web, puis revenir à la fenêtre : elle doit rester ouverte. Vérifier que le titre et le domaine correspondent à l'onglet source et que **Fermer** ferme la fenêtre sans fermer cet onglet.

## Vérifications de la version 0.1.1

Vérifier que la nouvelle icône apparaît et que le bouton **Fermer** ferme uniquement la fenêtre de l’extension.

## Mise à jour

Télécharger le nouveau ZIP, le décompresser, remplacer les fichiers dans le dossier local, puis recharger le module depuis `chrome://extensions` ou `about:debugging`.

## Documentation technique

- https://developer.chrome.com/docs/extensions/
- https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/activeTab_permission
- https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/

## Dépôt

https://github.com/steph75fr/SourceArticleFirefox
