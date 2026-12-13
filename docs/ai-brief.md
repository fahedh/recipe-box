# Project brief

## The goal

Recipe Box is a recipe website for one person on their own phone. They save recipes with ingredients and steps, find a recipe by an ingredient they have, and build a shopping list for the week. It is big, light and plain so it is easy to use in the kitchen. Recipes stay in the phone's browser with no accounts, and an Export and Import button keep them safe.

## Milestones, in order

### 1. Save and read recipes — done

**Id:** save-and-read

**Checks:** 5, written whole in the saved plan data at the end of this file.

### 2. Export, import and safe deleting — done

**Id:** export-import-safety

**Checks:** 4, written whole in the saved plan data at the end of this file.

### 3. Find a recipe by an ingredient — done

**Id:** find-by-ingredient

**Checks:** 4, written whole in the saved plan data at the end of this file.

### 4. Weekly shopping list — done

**Id:** shopping-list

**Checks:** 4, written whole in the saved plan data at the end of this file.

### 5. Put it online — done

**Id:** go-online

**Checks:** 3, written whole in the saved plan data at the end of this file.

### 6. Try it — done

**Id:** try-it

**Checks:** 3, written whole in the saved plan data at the end of this file.

### 7. Repair the online recipe and shopping-list buttons — done

**Id:** repair-online-buttons

**Checks:** 5, written whole in the saved plan data at the end of this file.

### 8. See your shopping-list total on your phone — done

**Id:** shopping-list-total

**Checks:** 6, written whole in the saved plan data at the end of this file.

### 9. Clear bought items while shopping — done

**Id:** clear-bought-items

**Checks:** 6, written whole in the saved plan data at the end of this file.

### 10. See how many shopping items are bought — not done

**Id:** shopping-bought-count

**Checks:**
- bought-count-labels: Beside the existing shopping-list total, the page shows progress such as 0 of 5 bought, 2 of 5 bought or 5 of 5 bought; bought means ticked, and the total includes every item.
- bought-count-updates: Ticking, unticking, adding ingredients or your own items, removing, clearing and Undo update progress immediately; reopening the page shows progress for the saved list.
- bought-count-empty: An empty list keeps its existing empty message without showing 0 of 0 bought.
- bought-count-keeps-data: Showing progress keeps saved recipes, shopping items, their order and ticks, and existing shopping controls working.
- bought-count-phone-look: The progress is easy for you to read on your phone, and pictures of /, /recipes/ and /shopping-list/, in that order, show the whole site still looks right to you. [You check it]
- shopping-bought-count-try-it: The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with bought progress beside the total. [When it publishes]

**Size:** S

**Work:** page and words

**Estimates:** plan as of 2026-12-13; days unknown; Claude unknown; Codex unknown

## Not now

- Sharing recipes or a shopping list with other family members, and any sign-in or accounts.
- Pulling a recipe in from another website's link.
- Online storage or syncing between devices.
- Payments, email, app stores, a custom web address or any paid service.

## Costs

One family member opens a small recipe site on their phone. Recipes are saved in the phone's browser, with no accounts, no online storage, no email and no payments.

- Where the website is served from: GitHub Pages, free. A web address your phone can open. Published sites can be up to 1 GB. There is a soft limit of about 100 GB of traffic a month, far above one family's use. Your code and history are visible to anyone, because the repository is public. Your recipes are not in it, since they stay on your phone. Needs a public repository or a paid GitHub plan. Your repository is public, so it qualifies.
  - month: $0.00 to $0.00 USD; 2026-12-10; sources pages-limits. Free for a public repository. GitHub's limits page does not state the price, so this relies on GitHub's published free offer for public repositories.

- month: $0.00 to $0.00 USD
- year: $0.00 to $0.00 USD
- once: $0.00 to $0.00 USD
- variable: $0.00 to $0.00 USD

- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits (accessed 2026-12-10)

## Owner answers incorporated

### your answer in the planning meeting

> Only me, on my own phone

### your answer in the planning meeting

> Start with saving and viewing recipes

### your answer in the planning meeting

> I can open a saved recipe on my phone while cooking

### your answer in the planning meeting

> Keep it free: recipes stay on my phone, with an Export button that saves them to a file and an Import button that loads that file back.

### your answer in the planning meeting

> Use these pages
> Pages: / /recipes /shopping-list

### your answer in the planning meeting

> Same, and I can also add my own items by hand

### your answer in the planning meeting

> Big text, big buttons, light and plain

### your answer in the planning meeting

> Yes, keep it all in the phone's browser

### your answer in the planning meeting

> Put it online free on GitHub Pages

### your answer in the planning meeting (I chose this for you)

> Remind me to export after changes, and ask before deleting

### your answer in the planning meeting

> No, I will type or paste my recipes myself

### your answer in the planning meeting

> An empty list with a big 'Add your first recipe' button

### your answer in the planning meeting

> Where the website is served from: GitHub Pages, free

### your answer in the planning meeting

> The online buttons still do nothing

### your answer in the planning meeting

> Use these pages
> Pages: / /recipes /shopping-list

### your answer in the planning meeting

> This change adds no planned service cost.

### your answer in the planning meeting

> Use these pages
> Pages: / /recipes /shopping-list

### your answer in the planning meeting

> Count every item, including ticked items

### your answer in the planning meeting

> This change adds no planned service cost.

### your answer in the planning meeting

> Confirm first, then offer Undo

### your answer in the planning meeting

> Use these pages
> Pages: /shopping-list/

### your answer in the planning meeting

> This change adds no planned service cost.

### your answer in the planning meeting

> Picture all three pages, in this order: /, /recipes/ and /shopping-list/. I want to see the whole site still looks right.

### your answer in the planning meeting

> This change adds no planned service cost.

## What needs the owner's go-ahead first

- Anything people see: its look or its words
- Paid services, and anything that could cost money
- Deleting data or files that cannot be restored
- Releases and deployments
- New secrets or keys, and who can sign in

## Open decisions




<!-- ai-brief-json
{"answers":[{"assumed":false,"id":"answer-card-1","text":"Only me, on my own phone"},{"assumed":false,"id":"answer-card-2","text":"Start with saving and viewing recipes"},{"assumed":false,"id":"answer-card-3","text":"I can open a saved recipe on my phone while cooking"},{"assumed":false,"id":"answer-card-4","text":"Keep it free: recipes stay on my phone, with an Export button that saves them to a file and an Import button that loads that file back."},{"assumed":false,"id":"answer-card-5","text":"Use these pages\nPages: / /recipes /shopping-list"},{"assumed":false,"id":"answer-card-6","text":"Same, and I can also add my own items by hand"},{"assumed":false,"id":"answer-card-7","text":"Big text, big buttons, light and plain"},{"assumed":false,"id":"answer-card-8","text":"Yes, keep it all in the phone's browser"},{"assumed":false,"id":"answer-card-9","text":"Put it online free on GitHub Pages"},{"assumed":true,"id":"answer-card-10","text":"Remind me to export after changes, and ask before deleting"},{"assumed":false,"id":"answer-card-11","text":"No, I will type or paste my recipes myself"},{"assumed":false,"id":"answer-card-12","text":"An empty list with a big 'Add your first recipe' button"},{"assumed":false,"id":"answer-card-13","text":"Where the website is served from: GitHub Pages, free"},{"assumed":false,"id":"answer-ea424470-card-2","text":"The online buttons still do nothing"},{"assumed":false,"id":"answer-ea424470-card-3","text":"Use these pages\nPages: / /recipes /shopping-list"},{"assumed":false,"id":"answer-ea424470-card-4","text":"This change adds no planned service cost."},{"assumed":false,"id":"answer-8e49a8e2-card-2","text":"Use these pages\nPages: / /recipes /shopping-list"},{"assumed":false,"id":"answer-8e49a8e2-card-3","text":"Count every item, including ticked items"},{"assumed":false,"id":"answer-8e49a8e2-card-4","text":"This change adds no planned service cost."},{"assumed":false,"id":"answer-7241d243-card-1","text":"Confirm first, then offer Undo"},{"assumed":false,"id":"answer-7241d243-card-2","text":"Use these pages\nPages: /shopping-list/"},{"assumed":false,"id":"answer-7241d243-card-3","text":"This change adds no planned service cost."},{"assumed":false,"id":"answer-44e11180-card-1","text":"Picture all three pages, in this order: /, /recipes/ and /shopping-list/. I want to see the whole site still looks right."},{"assumed":false,"id":"answer-44e11180-card-2","text":"This change adds no planned service cost."}],"answersWritten":["answer-card-1","answer-card-2","answer-card-3","answer-card-4","answer-card-5","answer-card-6","answer-card-7","answer-card-8","answer-card-9","answer-card-10","answer-card-11","answer-card-12","answer-card-13","answer-ea424470-card-2","answer-ea424470-card-3","answer-ea424470-card-4","answer-8e49a8e2-card-2","answer-8e49a8e2-card-3","answer-8e49a8e2-card-4","answer-7241d243-card-1","answer-7241d243-card-2","answer-7241d243-card-3","answer-44e11180-card-1","answer-44e11180-card-2"],"costs":{"area":"costs","currency":"USD","date":"2026-12-10","items":[{"id":"hosting","options":[{"catch":"Your code and history are visible to anyone, because the repository is public. Your recipes are not in it, since they stay on your phone.","compatibility":"Needs a public repository or a paid GitHub plan. Your repository is public, so it qualifies.","host":"pages","id":"hosting-pages","prices":[{"date":"2026-12-10","formula":null,"highMinor":0,"lowMinor":0,"note":"Free for a public repository. GitHub's limits page does not state the price, so this relies on GitHub's published free offer for public repositories.","period":"month","sourceIds":["pages-limits"],"status":"known"}],"recommended":true,"title":"GitHub Pages, free","whatYouGet":"A web address your phone can open. Published sites can be up to 1 GB. There is a soft limit of about 100 GB of traffic a month, far above one family's use.","why":"It matches your earlier choice and is free for a small personal site like this one."},{"catch":"Your phone in the kitchen cannot open it, so it does not meet your main need.","compatibility":"Works on this PC only.","host":"local","id":"hosting-local","prices":[{"date":"2026-12-10","formula":null,"highMinor":0,"lowMinor":0,"note":"Nothing is published, so there is no cost.","period":"month","sourceIds":[],"status":"known"}],"recommended":false,"title":"Keep it on this PC","whatYouGet":"You can try the site on this PC only.","why":"Nothing is published and nothing can cost money. Use it if you would rather not put the site online yet."}],"title":"Where the website is served from","why":"The page has to be online for your phone to open it in the kitchen."}],"kind":"cost","question":"Which way of putting Recipe Box online fits your plan to keep it free?","scenario":{"quantities":[{"id":"users","unit":"person using the site","value":1},{"id":"pages","unit":"pages","value":3}],"text":"One family member opens a small recipe site on their phone. Recipes are saved in the phone's browser, with no accounts, no online storage, no email and no payments."},"sources":[{"accessedOn":"2026-12-10","id":"pages-limits","publishedOn":null,"title":"GitHub Pages limits","url":"https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits"}],"total":{"month":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]},"once":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]},"variable":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]},"year":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]}},"v":1,"whyItMatters":"You chose free GitHub Pages, and recipes stay on your phone. So the only running cost is the place that serves the page. This card confirms that this is the whole bill.","youDecide":{"picks":[{"itemId":"hosting","optionId":"hosting-pages"}],"why":"GitHub Pages is free for your public repository and keeps the site reachable from your phone. Your recipes stay on the phone either way."}},"decisions":[],"goAhead":["Anything people see: its look or its words","Paid services, and anything that could cost money","Deleting data or files that cannot be restored","Releases and deployments","New secrets or keys, and who can sign in"],"goal":"Recipe Box is a recipe website for one person on their own phone. They save recipes with ingredients and steps, find a recipe by an ingredient they have, and build a shopping list for the week. It is big, light and plain so it is easy to use in the kitchen. Recipes stay in the phone's browser with no accounts, and an Export and Import button keep them safe.","milestones":[{"checks":[{"id":"add-recipe-kept","text":"You can add a recipe with a name, ingredients and steps, and it is still there after closing and reopening the browser."},{"id":"read-on-phone","text":"Opening a saved recipe shows big readable text and clear steps on a phone-sized screen without pinching to zoom."},{"id":"empty-first-visit","text":"A first visit with no recipes shows an empty list with a big Add your first recipe button."},{"id":"edit-recipe-kept","text":"You can edit a saved recipe and the change is kept."},{"by":"owner","id":"kitchen-look","text":"The recipe pages look big, light and plain, and are easy to read with messy hands."}],"done":true,"id":"save-and-read","kind":"page and words","size":"M","title":"Save and read recipes"},{"checks":[{"id":"export-file","text":"Export saves all recipes to a file."},{"id":"import-file","text":"Import loads that file back and the recipes reappear, without duplicating ones already there."},{"id":"confirm-delete","text":"Deleting a recipe asks for confirmation first, and cancelling keeps it."},{"id":"export-reminder","text":"A reminder appears when recipes have changed since the last export, and it goes away after exporting."}],"done":true,"id":"export-import-safety","kind":"page and words","size":"M","title":"Export, import and safe deleting"},{"checks":[{"id":"search-lists-matches","text":"Typing an ingredient on the recipes page lists only recipes that use it."},{"id":"search-forgiving","text":"Matching ignores capital letters and extra spaces."},{"id":"search-no-match","text":"When nothing matches, a plain message says so."},{"by":"owner","id":"search-thumb-friendly","text":"The search box and results are easy to use with a thumb on a phone-sized screen."}],"done":true,"id":"find-by-ingredient","kind":"page and words","size":"S","title":"Find a recipe by an ingredient"},{"checks":[{"id":"pick-recipes-adds-ingredients","text":"You can pick recipes for the week and their ingredients are added to the shopping list."},{"id":"add-own-items","text":"You can add your own items by hand, such as milk or soap."},{"id":"tick-remove-kept","text":"You can tick off and remove items, and the list is kept after closing the browser."},{"id":"one-combined-list","text":"Ingredients from several chosen recipes appear together in one list."}],"done":true,"id":"shopping-list","kind":"page and words","size":"M","title":"Weekly shopping list"},{"checks":[{"by":"publish","id":"site-online","text":"The site is online at its free GitHub Pages address and opens on a phone."},{"by":"publish","id":"change-reaches-live","text":"A change to the site reaches the live page."},{"by":"publish","id":"pages-open-directly","text":"The recipes page and the shopping list page open directly from their own addresses."}],"done":true,"id":"go-online","kind":"server","size":"S","title":"Put it online"},{"checks":[{"by":"owner","id":"try-cook-from-recipe","text":"You save a real family recipe on your phone and read it while cooking."},{"by":"owner","id":"try-find-and-list","text":"You find a recipe by an ingredient you have and build a week's shopping list."},{"by":"owner","id":"try-export-import","text":"You export your recipes, then import the file and see them return."}],"done":true,"id":"try-it","kind":"with-you","size":"S","title":"Try it"},{"checks":[{"id":"repair-online-save","text":"In the built site served under /recipe-box/ at phone width, Add and Save create a recipe with ingredients and steps that opens again after reloading."},{"id":"repair-online-search","text":"In that built site, searching by an ingredient finds the saved recipe, ignores capital letters and extra spaces, and shows a plain message when nothing matches."},{"id":"repair-online-shopping","text":"In that built site, choosing the recipe adds its ingredients to the shopping list; adding, ticking and removing an item work, and the result survives reloading."},{"id":"repair-online-keeps-data","text":"Opening the repaired built site with existing recipes and shopping items keeps them available without clearing browser data."},{"by":"publish","id":"repair-online-buttons-try-it","text":"The repaired version reaches https://fahedh.github.io/recipe-box/ and its recipes and shopping-list page addresses."}],"done":true,"estimates":{"asOf":"2026-12-13","basis":"plan","claudeWeekPct":null,"codexWeekPct":null,"days":null},"id":"repair-online-buttons","kind":"a fix","size":"S","title":"Repair the online recipe and shopping-list buttons"},{"checks":[{"id":"shopping-total-labels","text":"The top of the shopping-list page shows the total as 1 item or 8 items, and an empty list shows Your list is empty instead of 0 items."},{"id":"shopping-total-includes-ticks","text":"The total includes ticked items and stays unchanged when an item is ticked or unticked, including when every item is ticked."},{"id":"shopping-total-updates","text":"Adding, removing, undoing a removal or clearing the list updates the total immediately; reopening the page shows the total for the saved list."},{"id":"shopping-total-keeps-data","text":"Showing the total keeps existing recipes, shopping items and tick states unchanged."},{"by":"owner","id":"shopping-total-phone-look","text":"The total and empty-list message look big, light and plain, and are easy for you to read at the top of the phone page."},{"by":"publish","id":"shopping-list-total-try-it","text":"The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with the total and empty-list message."}],"done":true,"estimates":{"asOf":"2026-12-13","basis":"plan","claudeWeekPct":null,"codexWeekPct":null,"days":null},"id":"shopping-list-total","kind":"page and words","size":"S","title":"See your shopping-list total on your phone"},{"checks":[{"id":"bought-confirm-cancel","text":"Clear bought items asks for confirmation before removing anything; Cancel keeps the list unchanged, and no items are removed when none are ticked."},{"id":"bought-clear-saved","text":"Confirming removes only ticked items, keeps unticked items in order, updates the total or empty message immediately, and keeps that result after reloading, including when every item was ticked."},{"id":"bought-undo","text":"Undo restores the cleared items with their ticks and positions without duplicates or losing later additions; it is available until you leave or reload the page."},{"id":"bought-save-safety","text":"Clearing and Undo keep recipes unchanged; if saving fails, the list and recovery stay available with a plain error. Existing Clear list and individual removal still work."},{"by":"owner","id":"bought-phone-look","text":"The button, confirmation and Undo look big, light and plain, and feel easy to use on your phone."},{"by":"publish","id":"clear-bought-items-try-it","text":"The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with Clear bought items, confirmation and Undo."}],"done":true,"estimates":{"asOf":"2026-12-13","basis":"plan","claudeWeekPct":null,"codexWeekPct":null,"days":null},"id":"clear-bought-items","kind":"page and words","size":"S","title":"Clear bought items while shopping"},{"checks":[{"id":"bought-count-labels","text":"Beside the existing shopping-list total, the page shows progress such as 0 of 5 bought, 2 of 5 bought or 5 of 5 bought; bought means ticked, and the total includes every item."},{"id":"bought-count-updates","text":"Ticking, unticking, adding ingredients or your own items, removing, clearing and Undo update progress immediately; reopening the page shows progress for the saved list."},{"id":"bought-count-empty","text":"An empty list keeps its existing empty message without showing 0 of 0 bought."},{"id":"bought-count-keeps-data","text":"Showing progress keeps saved recipes, shopping items, their order and ticks, and existing shopping controls working."},{"by":"owner","id":"bought-count-phone-look","text":"The progress is easy for you to read on your phone, and pictures of /, /recipes/ and /shopping-list/, in that order, show the whole site still looks right to you."},{"by":"publish","id":"shopping-bought-count-try-it","text":"The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with bought progress beside the total."}],"done":false,"estimates":{"asOf":"2026-12-13","basis":"plan","claudeWeekPct":null,"codexWeekPct":null,"days":null},"id":"shopping-bought-count","kind":"page and words","size":"S","title":"See how many shopping items are bought"}],"notNow":["Sharing recipes or a shopping list with other family members, and any sign-in or accounts.","Pulling a recipe in from another website's link.","Online storage or syncing between devices.","Payments, email, app stores, a custom web address or any paid service."]}
-->
