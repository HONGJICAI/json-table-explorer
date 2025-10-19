<script lang="ts">
  import {
    queryTabs,
    activeTabId,
    sqlQuery,
    createNewTab,
    closeTab,
    switchTab,
    updateTabQuery,
    renameTab,
  } from './tabStore';

  // Only props needed from parent
  export let loading: boolean;
  export let jsonData: any;
  export let onExecuteQuery: () => void;
</script>

<div
  class="bg-gray-850 border-b border-gray-700"
  style="background-color: #1e1e1e;"
>
  <!-- Tabs Header -->
  <div class="flex items-center border-b border-gray-700 bg-gray-800">
    <div class="flex items-center flex-1 overflow-x-auto">
      {#each $queryTabs as tab}
        <div
          class="group relative flex items-center gap-2 px-4 py-2 border-r border-gray-700 cursor-pointer transition-colors {$activeTabId === tab.id ? 'bg-gray-850 text-blue-400' : 'text-gray-400 hover:bg-gray-750 hover:text-gray-300'}"
          style={$activeTabId === tab.id ? 'background-color: #1e1e1e;' : ''}
        >
          <button
            class="flex items-center gap-2 text-sm"
            on:click={() => switchTab(tab.id)}
            aria-label="Switch to {tab.name}"
          >
            <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clip-rule="evenodd"/>
            </svg>
            <input
              type="text"
              value={tab.name}
              on:input={(e) => renameTab(tab.id, (e.target as HTMLInputElement).value)}
              on:click|stopPropagation
              class="bg-transparent border-none outline-none focus:outline-none text-sm w-20"
              placeholder="Tab name"
            />
          </button>
          {#if $queryTabs.length > 1}
            <button
              on:click|stopPropagation={() => closeTab(tab.id)}
              class="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity"
              title="Close tab"
            >
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          {/if}
        </div>
      {/each}
      <button
        on:click={createNewTab}
        class="px-3 py-2 text-gray-400 hover:text-gray-300 hover:bg-gray-750 transition-colors"
        title="New query tab"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
        </svg>
      </button>
    </div>
    <div class="flex items-center gap-2 px-4 py-2 border-l border-gray-700">
      <button
        on:click={onExecuteQuery}
        disabled={loading || !jsonData}
        class="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm rounded transition-colors font-medium"
      >
        {#if loading}
          <svg
            class="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            ></circle>
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          Running...
        {:else}
          ▶ Run
        {/if}
      </button>
    </div>
  </div>
  
  <!-- Query Editor Textarea -->
  <textarea
    value={$sqlQuery}
    on:input={(e) => updateTabQuery((e.target as HTMLTextAreaElement).value)}
    rows="8"
    class="w-full px-4 py-3 bg-transparent text-gray-100 text-sm font-mono focus:outline-none resize-none"
    style="background-color: #1e1e1e;"
    placeholder="-- Write your SQL query here&#10;SELECT * FROM json_data"
    disabled={!jsonData}
  ></textarea>
</div>
