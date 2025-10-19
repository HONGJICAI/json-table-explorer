<script lang="ts">
  import { dbInitialized } from './dbService';
</script>

<header
  class="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between"
>
  <div class="flex items-center gap-4">
    <div class="flex items-center gap-2">
      <svg
        class="w-6 h-6 text-blue-500"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path
          d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"
        />
      </svg>
      <h1 class="text-lg font-semibold text-white">JSON Table Explorer</h1>
    </div>
    <div class="text-sm text-gray-400">|</div>
    <div class="text-sm text-gray-400">DuckDB Wasm Query Engine</div>
  </div>
  <div class="flex items-center gap-3">
    {#if !$dbInitialized}
      <span class="text-xs text-amber-400 flex items-center gap-2">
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
        Initializing...
      </span>
    {:else}
      <span class="text-xs text-green-400 flex items-center gap-1">
        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clip-rule="evenodd"
          />
        </svg>
        Connected
      </span>
    {/if}
  </div>
</header>
