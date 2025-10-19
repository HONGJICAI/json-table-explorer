<script lang="ts">
  export let dbInitialized: boolean;
  export let loading: boolean;
  export let jsonData: any;
  export let loadedTables: string[];
  export let selectedTable: string;
  export let tableSchemas: Record<string, any[]>;
  export let isDraggingOver: boolean;
  
  export let onTableSelect: (table: string) => void;
  export let onFileUpload: (event: Event) => void;
  export let onDragEnter: (event: DragEvent) => void;
  export let onDragOver: (event: DragEvent) => void;
  export let onDragLeave: (event: DragEvent) => void;
  export let onDrop: (event: DragEvent) => void;
</script>

<aside 
  class="w-64 bg-gray-800 border-r border-gray-700 flex flex-col relative transition-all"
  class:border-blue-500={isDraggingOver}
  class:border-2={isDraggingOver}
  on:dragenter={onDragEnter}
  on:dragover={onDragOver}
  on:dragleave={onDragLeave}
  on:drop={onDrop}
>
  {#if isDraggingOver}
    <div class="absolute inset-0 bg-blue-500/10 backdrop-blur-sm z-50 flex items-center justify-center border-2 border-blue-500 border-dashed">
      <div class="text-center">
        <svg class="w-16 h-16 mx-auto mb-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
        </svg>
        <p class="text-lg font-semibold text-blue-400">Drop JSON files here</p>
        <p class="text-sm text-gray-400 mt-2">Files will be loaded as tables</p>
      </div>
    </div>
  {/if}

  <div class="p-3 border-b border-gray-700">
    <h2 class="text-xs font-semibold text-gray-400 uppercase tracking-wide">
      Database Explorer
    </h2>
  </div>

  <div class="flex-1 overflow-y-auto p-2">
    {#if jsonData}
      <div class="mb-4">
        <div
          class="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-gray-300"
        >
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4z"
            />
            <path
              fill-rule="evenodd"
              d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"
              clip-rule="evenodd"
            />
          </svg>
          Tables
        </div>
        <div class="ml-4 space-y-1">
          {#each loadedTables as table}
            <div>
              <button
                class="w-full text-left px-3 py-1.5 text-sm rounded hover:bg-gray-700 {selectedTable ===
                table
                  ? 'bg-gray-700 text-blue-400'
                  : 'text-gray-300'} transition-colors flex items-center gap-2"
                on:click={() => onTableSelect(table)}
              >
                <svg
                  class="w-3 h-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fill-rule="evenodd"
                    d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"
                    clip-rule="evenodd"
                  />
                </svg>
                {table}
              </button>

              {#if selectedTable === table && tableSchemas[table]}
                <div class="ml-6 mt-1 space-y-1 pb-2">
                  {#each tableSchemas[table] as column}
                    <div
                      class="px-3 py-1 text-xs rounded hover:bg-gray-700 transition-colors"
                    >
                      <div class="text-gray-400">{column.column_name}</div>
                      <div class="text-gray-600 text-xs">
                        {column.data_type}
                      </div>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    {:else}
      <div class="px-3 py-4 text-sm text-gray-500 text-center">
        <svg
          class="w-12 h-12 mx-auto mb-2 text-gray-600"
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
        Load a JSON file to get started
      </div>
    {/if}
  </div>

  <!-- Load JSON Files -->
  <div class="border-t border-gray-700 p-3">
    <input
      type="file"
      accept=".json"
      multiple
      on:change={onFileUpload}
      class="hidden"
      id="fileUploadSidebar"
      disabled={!dbInitialized || loading}
    />
    <label
      for="fileUploadSidebar"
      class="flex items-center justify-center gap-2 w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded cursor-pointer transition-colors {!dbInitialized ||
      loading
        ? 'opacity-50 cursor-not-allowed'
        : ''}"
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
          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
        />
      </svg>
      Load JSON File(s)
    </label>
  </div>
</aside>
