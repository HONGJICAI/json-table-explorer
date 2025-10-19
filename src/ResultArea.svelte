<script lang="ts">
  export let queryResult: any[] | null;
  export let error: string | null;
  export let showResults: boolean;
  export let queryTime: string;
  export let jsonData: any;
  
  export let onDownloadResults: () => void;
</script>

<div class="flex-1 overflow-hidden bg-gray-900 flex flex-col">
  {#if error}
    <div class="p-4 bg-red-900/20 border-l-4 border-red-500">
      <div class="flex items-start gap-3">
        <svg
          class="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clip-rule="evenodd"
          />
        </svg>
        <div>
          <h3 class="text-sm font-semibold text-red-400 mb-1">
            Query Error
          </h3>
          <p class="text-sm text-red-300 font-mono">{error}</p>
        </div>
      </div>
    </div>
  {/if}

  {#if queryResult && showResults}
    <div
      class="border-b border-gray-700 px-4 py-2 bg-gray-800 flex items-center justify-between"
    >
      <div class="flex items-center gap-4 text-sm text-gray-300">
        <span class="font-semibold">Results</span>
        <span class="text-gray-500">|</span>
        <span>{queryResult.length} rows</span>
        {#if queryTime}
          <span class="text-gray-500">|</span>
          <span class="text-green-400">{queryTime}s</span>
        {/if}
      </div>
      <button
        on:click={onDownloadResults}
        class="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded transition-colors"
      >
        <svg
          class="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
          />
        </svg>
        Export JSON
      </button>
    </div>

    <div class="flex-1 overflow-auto">
      <table class="min-w-full text-sm">
        <thead class="bg-gray-800 sticky top-0 z-10">
          <tr>
            {#each Object.keys(queryResult[0] || {}) as header}
              <th
                class="px-4 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-700 whitespace-nowrap"
              >
                {header}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody class="bg-gray-900">
          {#each queryResult as row, i}
            <tr
              class="hover:bg-gray-800 border-b border-gray-800 transition-colors"
            >
              {#each Object.values(row) as cell}
                <td class="px-4 py-2 text-gray-300 whitespace-nowrap">
                  {typeof cell === "object" && cell !== null
                    ? JSON.stringify(cell)
                    : (cell ?? "NULL")}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if !error && jsonData}
    <div class="flex-1 flex items-center justify-center text-gray-500">
      <div class="text-center">
        <svg
          class="w-16 h-16 mx-auto mb-4 text-gray-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
        <p class="text-lg mb-2">Run a query to see results</p>
        <p class="text-sm">Write your SQL query above and click Run</p>
      </div>
    </div>
  {:else}
    <div class="flex-1 flex items-center justify-center text-gray-500">
      <div class="text-center">
        <svg
          class="w-16 h-16 mx-auto mb-4 text-gray-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>
        <p class="text-lg mb-2">No data loaded</p>
        <p class="text-sm">Click "Load JSON" to import your data</p>
      </div>
    </div>
  {/if}
</div>
