# Project brief

## The goal

Recipe Box is a recipe website for one person on their own phone. They save recipes with ingredients and steps, find a recipe by an ingredient they have, and build a shopping list for the week. It is big, light and plain so it is easy to use in the kitchen. Recipes stay in the phone's browser with no accounts, and an Export and Import button keep them safe.

## Milestones, in order

### 1. Save and read recipes — not done

**Id:** save-and-read

**Done when:** You can add a recipe with a name, ingredients and steps, and it is still there after closing and reopening the browser. Opening a saved recipe shows big readable text and clear steps on a phone-sized screen without pinching to zoom. A first visit with no recipes shows an empty list with a big Add your first recipe button. You can edit a saved recipe and the change is kept. The recipe pages look big, light and plain, and are easy to read with messy hands.

**Checks:**
- add-recipe-kept: You can add a recipe with a name, ingredients and steps, and it is still there after closing and reopening the browser.
- read-on-phone: Opening a saved recipe shows big readable text and clear steps on a phone-sized screen without pinching to zoom.
- empty-first-visit: A first visit with no recipes shows an empty list with a big Add your first recipe button.
- edit-recipe-kept: You can edit a saved recipe and the change is kept.
- kitchen-look: The recipe pages look big, light and plain, and are easy to read with messy hands. [You check it]

**Size:** M

**Work:** page and words

### 2. Export, import and safe deleting — not done

**Id:** export-import-safety

**Done when:** Export saves all recipes to a file. Import loads that file back and the recipes reappear, without duplicating ones already there. Deleting a recipe asks for confirmation first, and cancelling keeps it. A reminder appears when recipes have changed since the last export, and it goes away after exporting.

**Checks:**
- export-file: Export saves all recipes to a file.
- import-file: Import loads that file back and the recipes reappear, without duplicating ones already there.
- confirm-delete: Deleting a recipe asks for confirmation first, and cancelling keeps it.
- export-reminder: A reminder appears when recipes have changed since the last export, and it goes away after exporting.

**Size:** M

**Work:** page and words

### 3. Find a recipe by an ingredient — not done

**Id:** find-by-ingredient

**Done when:** Typing an ingredient on the recipes page lists only recipes that use it. Matching ignores capital letters and extra spaces. When nothing matches, a plain message says so. The search box and results are easy to use with a thumb on a phone-sized screen.

**Checks:**
- search-lists-matches: Typing an ingredient on the recipes page lists only recipes that use it.
- search-forgiving: Matching ignores capital letters and extra spaces.
- search-no-match: When nothing matches, a plain message says so.
- search-thumb-friendly: The search box and results are easy to use with a thumb on a phone-sized screen. [You check it]

**Size:** S

**Work:** page and words

### 4. Weekly shopping list — not done

**Id:** shopping-list

**Done when:** You can pick recipes for the week and their ingredients are added to the shopping list. You can add your own items by hand, such as milk or soap. You can tick off and remove items, and the list is kept after closing the browser. Ingredients from several chosen recipes appear together in one list.

**Checks:**
- pick-recipes-adds-ingredients: You can pick recipes for the week and their ingredients are added to the shopping list.
- add-own-items: You can add your own items by hand, such as milk or soap.
- tick-remove-kept: You can tick off and remove items, and the list is kept after closing the browser.
- one-combined-list: Ingredients from several chosen recipes appear together in one list.

**Size:** M

**Work:** page and words

### 5. Put it online — not done

**Id:** go-online

**Done when:** The site is online at its free GitHub Pages address and opens on a phone. A change to the site reaches the live page. The recipes page and the shopping list page open directly from their own addresses.

**Checks:**
- site-online: The site is online at its free GitHub Pages address and opens on a phone. [When it publishes]
- change-reaches-live: A change to the site reaches the live page. [When it publishes]
- pages-open-directly: The recipes page and the shopping list page open directly from their own addresses. [When it publishes]

**Size:** S

**Work:** server

### 6. Try it — not done

**Id:** try-it

**Done when:** You save a real family recipe on your phone and read it while cooking. You find a recipe by an ingredient you have and build a week's shopping list. You export your recipes, then import the file and see them return.

**Checks:**
- try-cook-from-recipe: You save a real family recipe on your phone and read it while cooking. [You check it]
- try-find-and-list: You find a recipe by an ingredient you have and build a week's shopping list. [You check it]
- try-export-import: You export your recipes, then import the file and see them return. [You check it]

**Size:** S

**Work:** With you

### 7. Repair the online recipe and shopping-list buttons — not done

**Id:** repair-online-buttons

**Done when:** In the built site served under /recipe-box/ at phone width, Add and Save create a recipe with ingredients and steps that opens again after reloading. In that built site, searching by an ingredient finds the saved recipe, ignores capital letters and extra spaces, and shows a plain message when nothing matches. In that built site, choosing the recipe adds its ingredients to the shopping list; adding, ticking and removing an item work, and the result survives reloading. Opening the repaired built site with existing recipes and shopping items keeps them available without clearing browser data. The repaired version reaches https://fahedh.github.io/recipe-box/ and its recipes and shopping-list page addresses.

**Checks:**
- repair-online-save: In the built site served under /recipe-box/ at phone width, Add and Save create a recipe with ingredients and steps that opens again after reloading.
- repair-online-search: In that built site, searching by an ingredient finds the saved recipe, ignores capital letters and extra spaces, and shows a plain message when nothing matches.
- repair-online-shopping: In that built site, choosing the recipe adds its ingredients to the shopping list; adding, ticking and removing an item work, and the result survives reloading.
- repair-online-keeps-data: Opening the repaired built site with existing recipes and shopping items keeps them available without clearing browser data.
- repair-online-buttons-try-it: The repaired version reaches https://fahedh.github.io/recipe-box/ and its recipes and shopping-list page addresses. [When it publishes]

**Size:** S

**Work:** a fix

**Estimates:** plan as of 2026-12-13; days unknown; Claude unknown; Codex unknown

### 8. See your shopping-list total on your phone — not done

**Id:** shopping-list-total

**Done when:** The top of the shopping-list page shows the total as 1 item or 8 items, and an empty list shows Your list is empty instead of 0 items. The total includes ticked items and stays unchanged when an item is ticked or unticked, including when every item is ticked. Adding, removing, undoing a removal or clearing the list updates the total immediately; reopening the page shows the total for the saved list. Showing the total keeps existing recipes, shopping items and tick states unchanged. The total and empty-list message look big, light and plain, and are easy for you to read at the top of the phone page. The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with the total and empty-list message.

**Checks:**
- shopping-total-labels: The top of the shopping-list page shows the total as 1 item or 8 items, and an empty list shows Your list is empty instead of 0 items.
- shopping-total-includes-ticks: The total includes ticked items and stays unchanged when an item is ticked or unticked, including when every item is ticked.
- shopping-total-updates: Adding, removing, undoing a removal or clearing the list updates the total immediately; reopening the page shows the total for the saved list.
- shopping-total-keeps-data: Showing the total keeps existing recipes, shopping items and tick states unchanged.
- shopping-total-phone-look: The total and empty-list message look big, light and plain, and are easy for you to read at the top of the phone page. [You check it]
- shopping-list-total-try-it: The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with the total and empty-list message. [When it publishes]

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

## What needs the owner's go-ahead first

- Anything people see: its look or its words
- Paid services, and anything that could cost money
- Deleting data or files that cannot be restored
- Releases and deployments
- New secrets or keys, and who can sign in

## Open decisions




<!-- ai-brief-json
{"answers":[{"assumed":false,"id":"answer-card-1","text":"Only me, on my own phone"},{"assumed":false,"id":"answer-card-2","text":"Start with saving and viewing recipes"},{"assumed":false,"id":"answer-card-3","text":"I can open a saved recipe on my phone while cooking"},{"assumed":false,"id":"answer-card-4","text":"Keep it free: recipes stay on my phone, with an Export button that saves them to a file and an Import button that loads that file back."},{"assumed":false,"id":"answer-card-5","text":"Use these pages\nPages: / /recipes /shopping-list"},{"assumed":false,"id":"answer-card-6","text":"Same, and I can also add my own items by hand"},{"assumed":false,"id":"answer-card-7","text":"Big text, big buttons, light and plain"},{"assumed":false,"id":"answer-card-8","text":"Yes, keep it all in the phone's browser"},{"assumed":false,"id":"answer-card-9","text":"Put it online free on GitHub Pages"},{"assumed":true,"id":"answer-card-10","text":"Remind me to export after changes, and ask before deleting"},{"assumed":false,"id":"answer-card-11","text":"No, I will type or paste my recipes myself"},{"assumed":false,"id":"answer-card-12","text":"An empty list with a big 'Add your first recipe' button"},{"assumed":false,"id":"answer-card-13","text":"Where the website is served from: GitHub Pages, free"},{"assumed":false,"id":"answer-ea424470-card-2","text":"The online buttons still do nothing"},{"assumed":false,"id":"answer-ea424470-card-3","text":"Use these pages\nPages: / /recipes /shopping-list"},{"assumed":false,"id":"answer-ea424470-card-4","text":"This change adds no planned service cost."},{"assumed":false,"id":"answer-8e49a8e2-card-2","text":"Use these pages\nPages: / /recipes /shopping-list"},{"assumed":false,"id":"answer-8e49a8e2-card-3","text":"Count every item, including ticked items"},{"assumed":false,"id":"answer-8e49a8e2-card-4","text":"This change adds no planned service cost."}],"answersWritten":["answer-card-1","answer-card-2","answer-card-3","answer-card-4","answer-card-5","answer-card-6","answer-card-7","answer-card-8","answer-card-9","answer-card-10","answer-card-11","answer-card-12","answer-card-13","answer-ea424470-card-2","answer-ea424470-card-3","answer-ea424470-card-4","answer-8e49a8e2-card-2","answer-8e49a8e2-card-3","answer-8e49a8e2-card-4"],"costs":{"area":"costs","currency":"USD","date":"2026-12-10","items":[{"id":"hosting","options":[{"catch":"Your code and history are visible to anyone, because the repository is public. Your recipes are not in it, since they stay on your phone.","compatibility":"Needs a public repository or a paid GitHub plan. Your repository is public, so it qualifies.","host":"pages","id":"hosting-pages","prices":[{"date":"2026-12-10","formula":null,"highMinor":0,"lowMinor":0,"note":"Free for a public repository. GitHub's limits page does not state the price, so this relies on GitHub's published free offer for public repositories.","period":"month","sourceIds":["pages-limits"],"status":"known"}],"recommended":true,"title":"GitHub Pages, free","whatYouGet":"A web address your phone can open. Published sites can be up to 1 GB. There is a soft limit of about 100 GB of traffic a month, far above one family's use.","why":"It matches your earlier choice and is free for a small personal site like this one."},{"catch":"Your phone in the kitchen cannot open it, so it does not meet your main need.","compatibility":"Works on this PC only.","host":"local","id":"hosting-local","prices":[{"date":"2026-12-10","formula":null,"highMinor":0,"lowMinor":0,"note":"Nothing is published, so there is no cost.","period":"month","sourceIds":[],"status":"known"}],"recommended":false,"title":"Keep it on this PC","whatYouGet":"You can try the site on this PC only.","why":"Nothing is published and nothing can cost money. Use it if you would rather not put the site online yet."}],"title":"Where the website is served from","why":"The page has to be online for your phone to open it in the kitchen."}],"kind":"cost","question":"Which way of putting Recipe Box online fits your plan to keep it free?","scenario":{"quantities":[{"id":"users","unit":"person using the site","value":1},{"id":"pages","unit":"pages","value":3}],"text":"One family member opens a small recipe site on their phone. Recipes are saved in the phone's browser, with no accounts, no online storage, no email and no payments."},"sources":[{"accessedOn":"2026-12-10","id":"pages-limits","publishedOn":null,"title":"GitHub Pages limits","url":"https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits"}],"total":{"month":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]},"once":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]},"variable":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]},"year":{"highMinor":0,"lowMinor":0,"note":"","unknownItemIds":[]}},"v":1,"whyItMatters":"You chose free GitHub Pages, and recipes stay on your phone. So the only running cost is the place that serves the page. This card confirms that this is the whole bill.","youDecide":{"picks":[{"itemId":"hosting","optionId":"hosting-pages"}],"why":"GitHub Pages is free for your public repository and keeps the site reachable from your phone. Your recipes stay on the phone either way."}},"decisions":[],"goAhead":["Anything people see: its look or its words","Paid services, and anything that could cost money","Deleting data or files that cannot be restored","Releases and deployments","New secrets or keys, and who can sign in"],"goal":"Recipe Box is a recipe website for one person on their own phone. They save recipes with ingredients and steps, find a recipe by an ingredient they have, and build a shopping list for the week. It is big, light and plain so it is easy to use in the kitchen. Recipes stay in the phone's browser with no accounts, and an Export and Import button keep them safe.","milestones":[{"checks":[{"id":"add-recipe-kept","text":"You can add a recipe with a name, ingredients and steps, and it is still there after closing and reopening the browser."},{"id":"read-on-phone","text":"Opening a saved recipe shows big readable text and clear steps on a phone-sized screen without pinching to zoom."},{"id":"empty-first-visit","text":"A first visit with no recipes shows an empty list with a big Add your first recipe button."},{"id":"edit-recipe-kept","text":"You can edit a saved recipe and the change is kept."},{"by":"owner","id":"kitchen-look","text":"The recipe pages look big, light and plain, and are easy to read with messy hands."}],"done":false,"doneWhen":"You can add a recipe with a name, ingredients and steps, and it is still there after closing and reopening the browser. Opening a saved recipe shows big readable text and clear steps on a phone-sized screen without pinching to zoom. A first visit with no recipes shows an empty list with a big Add your first recipe button. You can edit a saved recipe and the change is kept. The recipe pages look big, light and plain, and are easy to read with messy hands.","id":"save-and-read","kind":"page and words","size":"M","title":"Save and read recipes"},{"checks":[{"id":"export-file","text":"Export saves all recipes to a file."},{"id":"import-file","text":"Import loads that file back and the recipes reappear, without duplicating ones already there."},{"id":"confirm-delete","text":"Deleting a recipe asks for confirmation first, and cancelling keeps it."},{"id":"export-reminder","text":"A reminder appears when recipes have changed since the last export, and it goes away after exporting."}],"done":false,"doneWhen":"Export saves all recipes to a file. Import loads that file back and the recipes reappear, without duplicating ones already there. Deleting a recipe asks for confirmation first, and cancelling keeps it. A reminder appears when recipes have changed since the last export, and it goes away after exporting.","id":"export-import-safety","kind":"page and words","size":"M","title":"Export, import and safe deleting"},{"checks":[{"id":"search-lists-matches","text":"Typing an ingredient on the recipes page lists only recipes that use it."},{"id":"search-forgiving","text":"Matching ignores capital letters and extra spaces."},{"id":"search-no-match","text":"When nothing matches, a plain message says so."},{"by":"owner","id":"search-thumb-friendly","text":"The search box and results are easy to use with a thumb on a phone-sized screen."}],"done":false,"doneWhen":"Typing an ingredient on the recipes page lists only recipes that use it. Matching ignores capital letters and extra spaces. When nothing matches, a plain message says so. The search box and results are easy to use with a thumb on a phone-sized screen.","id":"find-by-ingredient","kind":"page and words","size":"S","title":"Find a recipe by an ingredient"},{"checks":[{"id":"pick-recipes-adds-ingredients","text":"You can pick recipes for the week and their ingredients are added to the shopping list."},{"id":"add-own-items","text":"You can add your own items by hand, such as milk or soap."},{"id":"tick-remove-kept","text":"You can tick off and remove items, and the list is kept after closing the browser."},{"id":"one-combined-list","text":"Ingredients from several chosen recipes appear together in one list."}],"done":false,"doneWhen":"You can pick recipes for the week and their ingredients are added to the shopping list. You can add your own items by hand, such as milk or soap. You can tick off and remove items, and the list is kept after closing the browser. Ingredients from several chosen recipes appear together in one list.","id":"shopping-list","kind":"page and words","size":"M","title":"Weekly shopping list"},{"checks":[{"by":"publish","id":"site-online","text":"The site is online at its free GitHub Pages address and opens on a phone."},{"by":"publish","id":"change-reaches-live","text":"A change to the site reaches the live page."},{"by":"publish","id":"pages-open-directly","text":"The recipes page and the shopping list page open directly from their own addresses."}],"done":false,"doneWhen":"The site is online at its free GitHub Pages address and opens on a phone. A change to the site reaches the live page. The recipes page and the shopping list page open directly from their own addresses.","id":"go-online","kind":"server","size":"S","title":"Put it online"},{"checks":[{"by":"owner","id":"try-cook-from-recipe","text":"You save a real family recipe on your phone and read it while cooking."},{"by":"owner","id":"try-find-and-list","text":"You find a recipe by an ingredient you have and build a week's shopping list."},{"by":"owner","id":"try-export-import","text":"You export your recipes, then import the file and see them return."}],"done":false,"doneWhen":"You save a real family recipe on your phone and read it while cooking. You find a recipe by an ingredient you have and build a week's shopping list. You export your recipes, then import the file and see them return.","id":"try-it","kind":"with-you","size":"S","title":"Try it"},{"checks":[{"id":"repair-online-save","text":"In the built site served under /recipe-box/ at phone width, Add and Save create a recipe with ingredients and steps that opens again after reloading."},{"id":"repair-online-search","text":"In that built site, searching by an ingredient finds the saved recipe, ignores capital letters and extra spaces, and shows a plain message when nothing matches."},{"id":"repair-online-shopping","text":"In that built site, choosing the recipe adds its ingredients to the shopping list; adding, ticking and removing an item work, and the result survives reloading."},{"id":"repair-online-keeps-data","text":"Opening the repaired built site with existing recipes and shopping items keeps them available without clearing browser data."},{"by":"publish","id":"repair-online-buttons-try-it","text":"The repaired version reaches https://fahedh.github.io/recipe-box/ and its recipes and shopping-list page addresses."}],"done":false,"doneWhen":"In the built site served under /recipe-box/ at phone width, Add and Save create a recipe with ingredients and steps that opens again after reloading. In that built site, searching by an ingredient finds the saved recipe, ignores capital letters and extra spaces, and shows a plain message when nothing matches. In that built site, choosing the recipe adds its ingredients to the shopping list; adding, ticking and removing an item work, and the result survives reloading. Opening the repaired built site with existing recipes and shopping items keeps them available without clearing browser data. The repaired version reaches https://fahedh.github.io/recipe-box/ and its recipes and shopping-list page addresses.","estimates":{"asOf":"2026-12-13","basis":"plan","claudeWeekPct":null,"codexWeekPct":null,"days":null},"id":"repair-online-buttons","kind":"a fix","size":"S","title":"Repair the online recipe and shopping-list buttons"},{"checks":[{"id":"shopping-total-labels","text":"The top of the shopping-list page shows the total as 1 item or 8 items, and an empty list shows Your list is empty instead of 0 items."},{"id":"shopping-total-includes-ticks","text":"The total includes ticked items and stays unchanged when an item is ticked or unticked, including when every item is ticked."},{"id":"shopping-total-updates","text":"Adding, removing, undoing a removal or clearing the list updates the total immediately; reopening the page shows the total for the saved list."},{"id":"shopping-total-keeps-data","text":"Showing the total keeps existing recipes, shopping items and tick states unchanged."},{"by":"owner","id":"shopping-total-phone-look","text":"The total and empty-list message look big, light and plain, and are easy for you to read at the top of the phone page."},{"by":"publish","id":"shopping-list-total-try-it","text":"The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with the total and empty-list message."}],"done":false,"doneWhen":"The top of the shopping-list page shows the total as 1 item or 8 items, and an empty list shows Your list is empty instead of 0 items. The total includes ticked items and stays unchanged when an item is ticked or unticked, including when every item is ticked. Adding, removing, undoing a removal or clearing the list updates the total immediately; reopening the page shows the total for the saved list. Showing the total keeps existing recipes, shopping items and tick states unchanged. The total and empty-list message look big, light and plain, and are easy for you to read at the top of the phone page. The shopping-list page at https://fahedh.github.io/recipe-box/shopping-list/ serves the version with the total and empty-list message.","estimates":{"asOf":"2026-12-13","basis":"plan","claudeWeekPct":null,"codexWeekPct":null,"days":null},"id":"shopping-list-total","kind":"page and words","size":"S","title":"See your shopping-list total on your phone"}],"notNow":["Sharing recipes or a shopping list with other family members, and any sign-in or accounts.","Pulling a recipe in from another website's link.","Online storage or syncing between devices.","Payments, email, app stores, a custom web address or any paid service."]}
-->
