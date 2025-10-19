import { writable, derived } from 'svelte/store';

export interface QueryTab {
  id: number;
  name: string;
  query: string;
}

// Core stores
export const queryTabs = writable<QueryTab[]>([
  { id: 1, name: 'Query 1', query: '' }
]);
export const activeTabId = writable<number>(1);
export const nextTabId = writable<number>(2);

// Derived stores
export const activeTab = derived(
  [queryTabs, activeTabId],
  ([$queryTabs, $activeTabId]) => {
    return $queryTabs.find(tab => tab.id === $activeTabId);
  }
);

export const sqlQuery = derived(activeTab, ($activeTab) => {
  return $activeTab?.query || '';
});

/**
 * Create a new query tab
 */
export function createNewTab(): void {
  let nextId: number = 0;
  
  nextTabId.update(n => {
    nextId = n;
    return n + 1;
  });
  
  const newTab: QueryTab = {
    id: nextId,
    name: `Query ${nextId}`,
    query: ''
  };
  
  queryTabs.update(tabs => [...tabs, newTab]);
  activeTabId.set(nextId);
}

/**
 * Close a tab by ID
 */
export function closeTab(tabId: number): void {
  let currentTabs: QueryTab[] = [];
  let currentActiveId: number = 0;
  
  // Get current values
  const unsubTabs = queryTabs.subscribe(tabs => currentTabs = tabs);
  const unsubActive = activeTabId.subscribe(id => currentActiveId = id);
  unsubTabs();
  unsubActive();
  
  // Don't close the last tab
  if (currentTabs.length === 1) return;
  
  queryTabs.update(tabs => tabs.filter(tab => tab.id !== tabId));
  
  // If we closed the active tab, switch to the first available one
  if (currentActiveId === tabId) {
    const unsubNewTabs = queryTabs.subscribe(tabs => {
      if (tabs.length > 0) {
        activeTabId.set(tabs[0].id);
      }
    });
    unsubNewTabs();
  }
}

/**
 * Switch to a different tab
 */
export function switchTab(tabId: number): void {
  activeTabId.set(tabId);
}

/**
 * Update the query of the active tab
 */
export function updateTabQuery(newQuery: string): void {
  let currentActiveId: number = 0;
  const unsub = activeTabId.subscribe(id => currentActiveId = id);
  unsub();
  
  queryTabs.update(tabs =>
    tabs.map(tab =>
      tab.id === currentActiveId ? { ...tab, query: newQuery } : tab
    )
  );
}

/**
 * Rename a tab
 */
export function renameTab(tabId: number, newName: string): void {
  queryTabs.update(tabs =>
    tabs.map(tab =>
      tab.id === tabId ? { ...tab, name: newName } : tab
    )
  );
}

/**
 * Initialize the first tab with a query
 */
export function initializeWithQuery(query: string): void {
  queryTabs.update(tabs => {
    if (tabs.length > 0) {
      return tabs.map((tab, index) =>
        index === 0 ? { ...tab, query } : tab
      );
    }
    return tabs;
  });
}

/**
 * Reset tabs to initial state
 */
export function resetTabs(): void {
  queryTabs.set([{ id: 1, name: 'Query 1', query: '' }]);
  activeTabId.set(1);
  nextTabId.set(2);
}
