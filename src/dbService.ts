import { writable, get } from 'svelte/store';
import * as duckdb from '@duckdb/duckdb-wasm';
import type { AsyncDuckDB, AsyncDuckDBConnection } from '@duckdb/duckdb-wasm';

// Stores for reactive state
export const dbInitialized = writable(false);
export const loading = writable(false);
export const error = writable<string | null>(null);

// Internal state
let db: AsyncDuckDB | null = null;
let conn: AsyncDuckDBConnection | null = null;

/**
 * Initialize DuckDB and establish connection
 */
export async function initializeDatabase(): Promise<void> {
  try {
    loading.set(true);
    error.set(null);

    // Initialize DuckDB
    const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();
    const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);

    const worker_url = URL.createObjectURL(
      new Blob([`importScripts("${bundle.mainWorker}");`], {
        type: 'text/javascript',
      })
    );

    const worker = new Worker(worker_url);
    const logger = new duckdb.ConsoleLogger();
    db = new duckdb.AsyncDuckDB(logger, worker);
    await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
    URL.revokeObjectURL(worker_url);

    conn = await db.connect();
    dbInitialized.set(true);
    loading.set(false);
  } catch (e: any) {
    error.set('Failed to initialize DuckDB: ' + e.message);
    loading.set(false);
    throw e;
  }
}

/**
 * Load JSON data into a table
 */
export async function loadTable(
  tableName: string,
  data: any[],
  fileName: string = 'data.json'
): Promise<void> {
  if (!db || !conn) {
    throw new Error('Database not initialized');
  }

  try {
    loading.set(true);
    error.set(null);

    // Register the JSON file in DuckDB's virtual file system
    await db.registerFileText(fileName, JSON.stringify(data));

    // Drop table if it exists and create a new one from JSON data
    await conn.query(`DROP TABLE IF EXISTS ${tableName}`);
    await conn.query(
      `CREATE TABLE ${tableName} AS SELECT * FROM read_json_auto('${fileName}')`
    );

    loading.set(false);
  } catch (e: any) {
    error.set('Failed to load table: ' + e.message);
    loading.set(false);
    throw e;
  }
}

/**
 * Convert BigInt values to numbers (or strings if too large)
 */
function convertBigInt(value: any): any {
  if (typeof value === 'bigint') {
    // For values that fit in Number range, convert to number
    if (value <= Number.MAX_SAFE_INTEGER && value >= Number.MIN_SAFE_INTEGER) {
      return Number(value);
    }
    // For larger values, convert to string to preserve precision
    return value.toString();
  }
  if (value && typeof value === 'object') {
    if (Array.isArray(value)) {
      return value.map(convertBigInt);
    }
    const converted: any = {};
    for (const [k, v] of Object.entries(value)) {
      converted[k] = convertBigInt(v);
    }
    return converted;
  }
  return value;
}

/**
 * Execute a SQL query and return results
 */
export async function executeQuery(
  query: string
): Promise<{ data: any[]; executionTime: number }> {
  if (!conn) {
    throw new Error('Database not initialized');
  }

  try {
    loading.set(true);
    error.set(null);

    const startTime = performance.now();
    const result = await conn.query(query);
    const endTime = performance.now();

    const rawData = result.toArray().map((row) => Object.fromEntries(row));
    // Convert BigInt values to numbers/strings
    const data = rawData.map(convertBigInt);
    const executionTime = (endTime - startTime) / 1000;

    loading.set(false);
    return { data, executionTime };
  } catch (e: any) {
    error.set('Query error: ' + e.message);
    loading.set(false);
    throw e;
  }
}

/**
 * Get schema information for a table
 */
export async function getTableSchema(
  tableName: string
): Promise<Array<{ column_name: string; data_type: string }>> {
  if (!conn) {
    throw new Error('Database not initialized');
  }

  try {
    const result = await conn.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = '${tableName}'
    `);
    return result.toArray().map((row) => Object.fromEntries(row)) as Array<{
      column_name: string;
      data_type: string;
    }>;
  } catch (e: any) {
    console.error('Failed to load schema:', e);
    throw e;
  }
}

/**
 * Check if database is initialized
 */
export function isInitialized(): boolean {
  return db !== null && conn !== null;
}

/**
 * Get database instance (for advanced use cases)
 */
export function getDatabase(): AsyncDuckDB | null {
  return db;
}

/**
 * Get connection instance (for advanced use cases)
 */
export function getConnection(): AsyncDuckDBConnection | null {
  return conn;
}
