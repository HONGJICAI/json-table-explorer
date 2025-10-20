<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, keymap, lineNumbers } from '@codemirror/view';
  import { EditorState, Compartment } from '@codemirror/state';
  import { sql } from '@codemirror/lang-sql';
  import { oneDark } from '@codemirror/theme-one-dark';
  import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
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
  export let loadedTables: string[] = [];
  export let tableSchemas: Record<string, any[]> = {};

  let editorContainer: HTMLDivElement;
  let editorView: EditorView | null = null;
  let readOnlyCompartment = new Compartment();

  // DuckDB query-focused keywords
  const duckdbKeywords = [
    // Core query keywords
    'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET',
    // Joins
    'JOIN', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'CROSS JOIN',
    'ON', 'USING',
    // Set operations
    'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT',
    // Subqueries & CTEs
    'WITH', 'AS', 'IN', 'EXISTS', 'ANY', 'ALL',
    // Aggregates
    'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'STRING_AGG', 'ARRAY_AGG',
    // Window functions
    'OVER', 'PARTITION BY', 'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'LAG', 'LEAD',
    // Conditionals
    'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'IF', 'COALESCE', 'NULLIF',
    // Data types & casting
    'CAST', 'VARCHAR', 'INTEGER', 'BIGINT', 'DOUBLE', 'BOOLEAN', 'DATE', 'TIMESTAMP',
    // JSON functions (DuckDB specific)
    'JSON_EXTRACT', 'JSON_EXTRACT_PATH', 'JSON_ARRAY_LENGTH',
    // String functions
    'CONCAT', 'UPPER', 'LOWER', 'TRIM', 'SUBSTRING', 'REPLACE', 'LIKE', 'ILIKE',
    // Logic & comparison
    'AND', 'OR', 'NOT', 'IS', 'NULL', 'TRUE', 'FALSE',
    'BETWEEN', 'DISTINCT',
    // Other useful
    'DESC', 'ASC', 'NULLS FIRST', 'NULLS LAST',
  ];

  // Custom completion source for DuckDB keywords and context-aware suggestions
  function duckdbCompletions(context: any) {
    let word = context.matchBefore(/\w*/);
    if (!word || (word.from == word.to && !context.explicit)) return null;
    
    // Get the text before the cursor to check context
    const textBefore = context.state.doc.sliceString(0, context.pos).toUpperCase();
    const options = [];
    
    // Check if we're after FROM, JOIN, etc. - suggest table names
    const afterFromPattern = /\b(FROM|JOIN|INTO|UPDATE)\s+\w*$/i;
    if (afterFromPattern.test(textBefore)) {
      // Suggest table names with higher priority
      loadedTables.forEach(table => {
        options.push({
          label: table,
          type: "type",
          detail: "table",
          boost: 10, // High priority for tables in this context
        });
      });
    }
    
    // Check if we're in a SELECT clause or after WHERE - suggest column names
    const inSelectOrWhere = /\b(SELECT|WHERE|HAVING|ORDER BY|GROUP BY)\b/i.test(textBefore);
    if (inSelectOrWhere && loadedTables.length > 0) {
      // Add columns from all loaded tables
      loadedTables.forEach(table => {
        const schema = tableSchemas[table];
        if (schema && Array.isArray(schema)) {
          schema.forEach(column => {
            options.push({
              label: column.column_name,
              type: "property",
              detail: `${table}.${column.data_type}`,
              boost: 5, // Medium priority for columns
            });
          });
        }
      });
    }
    
    // Always include DuckDB keywords
    duckdbKeywords.forEach(keyword => {
      options.push({
        label: keyword,
        type: "keyword",
        boost: keyword.includes(' ') ? -1 : 0,
      });
    });
    
    return {
      from: word.from,
      options: options
    };
  }

  // Custom theme to match your existing styles
  const customTheme = EditorView.theme({
    "&": {
      height: "100%",
      fontSize: "14px",
      backgroundColor: "#1e1e1e",
    },
    ".cm-content": {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      padding: "12px 0",
      color: "#e5e7eb",
      caretColor: "#60a5fa",
    },
    ".cm-gutters": {
      backgroundColor: "#1e1e1e",
      color: "#6b7280",
      border: "none",
      paddingRight: "8px",
      paddingLeft: "12px",
    },
    ".cm-lineNumbers": {
      minWidth: "32px",
      color: "#6b7280",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "#9ca3af",
    },
    ".cm-activeLine": {
      backgroundColor: "#2d2d2d",
    },
    ".cm-selectionBackground, ::selection": {
      backgroundColor: "#264f78 !important",
    },
    ".cm-focused .cm-selectionBackground, .cm-focused ::selection": {
      backgroundColor: "#264f78 !important",
    },
    ".cm-cursor": {
      borderLeftColor: "#60a5fa",
    },
    "&.cm-focused": {
      outline: "none",
    },
    // Autocomplete dropdown styling
    ".cm-tooltip-autocomplete": {
      backgroundColor: "#2d2d2d",
      border: "1px solid #3f3f3f",
      borderRadius: "4px",
      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.3)",
    },
    ".cm-tooltip-autocomplete ul": {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "13px",
    },
    ".cm-tooltip-autocomplete ul li": {
      padding: "4px 8px",
      color: "#e5e7eb",
    },
    ".cm-tooltip-autocomplete ul li[aria-selected]": {
      backgroundColor: "#264f78",
      color: "#ffffff",
    },
    ".cm-completionIcon": {
      width: "16px",
      marginRight: "6px",
    },
    ".cm-completionLabel": {
      color: "#e5e7eb",
    },
    ".cm-completionDetail": {
      color: "#9ca3af",
      fontStyle: "italic",
      marginLeft: "8px",
    },
  }, { dark: true });

  onMount(() => {
    if (!editorContainer) return;

    // Build schema from loaded tables and their columns
    const schema: Record<string, string[]> = {};
    loadedTables.forEach(table => {
      const columns = tableSchemas[table];
      if (columns && Array.isArray(columns)) {
        schema[table] = columns.map(col => col.column_name);
      } else {
        schema[table] = ["*"];
      }
    });
    
    // Fallback if no tables loaded
    if (loadedTables.length === 0) {
      schema.json_data = ["*"];
    }

    const startState = EditorState.create({
      doc: $sqlQuery,
      extensions: [
        lineNumbers(),
        sql({
          schema: schema,
          upperCaseKeywords: true,
        }),
        autocompletion({
          activateOnTyping: true,
          override: [duckdbCompletions],
        }),
        oneDark,
        customTheme,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newValue = update.state.doc.toString();
            updateTabQuery(newValue);
          }
        }),
        readOnlyCompartment.of(EditorState.readOnly.of(!jsonData)),
        keymap.of([
          ...completionKeymap,
          {
            key: "Ctrl-Enter",
            run: () => {
              if (!loading && jsonData) {
                onExecuteQuery();
              }
              return true;
            },
          },
          {
            key: "Cmd-Enter", // For Mac users
            run: () => {
              if (!loading && jsonData) {
                onExecuteQuery();
              }
              return true;
            },
          },
        ]),
      ],
    });

    editorView = new EditorView({
      state: startState,
      parent: editorContainer,
    });
  });

  // Update editor when query changes externally (e.g., tab switch)
  $: if (editorView && editorView.state.doc.toString() !== $sqlQuery) {
    editorView.dispatch({
      changes: {
        from: 0,
        to: editorView.state.doc.length,
        insert: $sqlQuery,
      },
    });
  }

  // Update read-only state when jsonData changes
  $: if (editorView) {
    editorView.dispatch({
      effects: readOnlyCompartment.reconfigure(EditorState.readOnly.of(!jsonData)),
    });
  }

  onDestroy(() => {
    editorView?.destroy();
  });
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
  
  <!-- Query Editor with CodeMirror -->
  <div
    bind:this={editorContainer}
    class="w-full"
    style="height: 200px; background-color: #1e1e1e; overflow: auto;"
  ></div>
</div>
