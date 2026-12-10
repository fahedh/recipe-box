import { describe, expect, it } from 'vitest';
import { sitePages } from './pages';

describe('site pages', () => {
  it('lists the home, recipes and shopping list pages', () => {
    expect(sitePages.map((p) => p.path)).toEqual(['', 'recipes/', 'shopping-list/']);
  });
});
