import { startHomeCount } from './home-count';
import type { KeyValueStore } from './recipes';

// Access localStorage inside the storage helpers' try/catch, including a blocked getter.
const store: KeyValueStore = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

startHomeCount(
  {
    countElement: () => document.getElementById('recipe-count'),
    onPageShow: (listener) => window.addEventListener('pageshow', listener),
  },
  store,
);
