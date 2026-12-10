export interface SitePage {
  name: string;
  /** Path of the page's own folder, relative to the site root. */
  path: string;
}

/** The three pages of the site, each a real HTML file that opens from its own address. */
export const sitePages: readonly SitePage[] = [
  { name: 'Home', path: '' },
  { name: 'Recipes', path: 'recipes/' },
  { name: 'Shopping list', path: 'shopping-list/' },
];
