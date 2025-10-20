import { EditorView } from '@codemirror/view';
import type { CompletionContext, CompletionResult, Completion } from '@codemirror/autocomplete';

// DuckDB query-focused keywords
export const duckdbKeywords = [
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
export function createDuckDBCompletions(
  loadedTables: string[],
  tableSchemas: Record<string, any[]>
) {
  return function duckdbCompletions(context: CompletionContext): CompletionResult | null {
    let word = context.matchBefore(/\w*/);
    if (!word || (word.from == word.to && !context.explicit)) return null;
    
    // Get the text before the cursor to check context
    const textBefore = context.state.doc.sliceString(0, context.pos).toUpperCase();
    const options: Completion[] = [];
    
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
  };
}

// Build schema from loaded tables and their columns
export function buildSchema(
  loadedTables: string[],
  tableSchemas: Record<string, any[]>
): Record<string, string[]> {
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
  
  return schema;
}

// Custom theme to match the application's dark theme
export const customTheme = EditorView.theme({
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
