# Recipe Box

Recipe Box is a small recipe website for one person, made to use on a phone in the kitchen. The text and buttons are big and the pages are plain, so it is easy to use with messy hands.

- **Recipes:** save recipes with a name, ingredients and steps, and read them while you cook.
- **Find by ingredient:** type an ingredient you have on Home or the Recipes page to see only the recipes that use it. Home shows your saved recipe total beside the search box, even while filtering.
- **Shopping list:** pick recipes for the week to add their ingredients, add your own items such as milk or soap, tick items off and print the list.

## Where your recipes are kept

Your recipes and shopping list are saved only in the web browser you use. There are no accounts, no sign-in and no automatic syncing. Nothing is sent anywhere.

This means the browser does **not** carry your recipes to other places by itself. Your recipes will not show up if you:

- clear the browser's data (history, cookies or site data),
- use a different browser or a different phone or computer, or
- open the site from a different address (for example, the online site and a copy on your PC each keep their own recipes).

Export and Import, explained below, are how you keep your recipes safe and move them.

## Run it on your PC (for development)

You need [Node.js](https://nodejs.org/) with npm (npm comes with Node.js). Version 22 is the one the project's checks use.

In a terminal, in the project folder:

```
npm ci
npm run dev
```

`npm ci` installs what the project needs (only the first time, or after an update). `npm run dev` starts the site at <http://localhost:5173/>. Open that address in a browser. Press Ctrl+C in the terminal to stop it.

This is the hands-on setup for working on the code. It is separate from **Try it** on FHD_DELL in the dashboard, which starts the site for you. Either way, recipes saved on `localhost` stay in that browser on that PC and are not the same as the recipes on your phone.

## Back up your recipes (Export)

On the **Recipes** page, under **Back up your recipes**:

1. Tap **Export**. The browser downloads a file named `recipe-box-export.json` with all your recipes. (It does not include the shopping list.)
2. Check that the file really downloaded, for example in your Downloads folder.
3. Keep a copy somewhere safe outside the browser, such as your computer, a USB stick or your own cloud folder.
4. Export again after you add or change recipes. When recipes have changed since your last export, the Recipes page shows a reminder; it goes away after you export.

## Restore your recipes (Import)

On the **Recipes** page, tap **Import** and choose a file you saved with Export.

Import matches recipes by their ID, which each recipe gets when it is first saved. It does not compare names or contents.

- Recipes in the file with an ID that is not here yet are added.
- If a recipe with the same ID is already here, the copy that was saved most recently is kept.
- Importing the same file again does not duplicate those recipes, so it is safe to repeat.
- Two recipes that were typed in separately are different recipes, even if they have the same name or ingredients. They have different IDs, so both are kept.
- Recipes already here that are not in the file are left alone.
- If the file is not a Recipe Box export, or is damaged, it is refused and your recipes are not changed. A message says what happened.

**To move recipes to another browser or phone:** Export on the old one, copy the file to the new one (for example by email to yourself or a USB cable), then open Recipe Box there and Import the file. You do not need to delete any recipes to try this: Import only adds or updates.
