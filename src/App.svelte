<script lang="ts">
  import { onMount } from "svelte";
  import TopNav from "./TopNav.svelte";
  import Sidebar from "./Sidebar.svelte";
  import QueryEditor from "./QueryEditor.svelte";
  import ResultArea from "./ResultArea.svelte";
  import { embeddedSampleData } from "./data.js";
  import {
    dbInitialized,
    loading as dbLoading,
    error as dbError,
    initializeDatabase,
    loadTable,
    executeQuery as dbExecuteQuery,
    getTableSchema,
    isInitialized,
  } from "./dbService";
  import { sqlQuery, initializeWithQuery } from "./tabStore";

  // Combine loading states
  $: isLoading = loading || $dbLoading;

  let jsonData = null;
  let queryResult = null;
  let error = null;
  let loading = false;
  let selectedTable = "";
  let tableSchemas = {}; // Store schemas per table
  let showResults = false;
  let queryTime = "";
  let loadedTables = [];

  // Drag and drop state
  let isDraggingOver = false;

  onMount(() => {
    // Add global drag and drop event listeners
    document.addEventListener("dragenter", handleDragEnter);
    document.addEventListener("dragover", handleDragOver);
    document.addEventListener("dragleave", handleDragLeave);
    document.addEventListener("drop", handleDrop);

    // Initialize DuckDB asynchronously
    (async () => {
      try {
        await initializeDatabase();

        // Load embedded sample data as initial table
        await loadTable("sample_data", embeddedSampleData, "sample-data.json");

        loadedTables = ["sample_data"];
        selectedTable = "sample_data";

        // Set initial query in the first tab
        initializeWithQuery("SELECT * FROM sample_data");

        jsonData = embeddedSampleData;
        await loadTableSchema();
        await executeQuery();
      } catch (e) {
        console.error("Initialization failed:", e);
      }
    })();

    // Cleanup function
    return () => {
      document.removeEventListener("dragenter", handleDragEnter);
      document.removeEventListener("dragover", handleDragOver);
      document.removeEventListener("dragleave", handleDragLeave);
      document.removeEventListener("drop", handleDrop);
    };
  });

  async function processJsonFile(file: File) {
    try {
      loading = true;
      error = null;

      const text = await file.text();
      const data = JSON.parse(text);
      const dataArray = Array.isArray(data) ? data : [data];

      // Table name from file name (remove extension, spaces to underscores)
      let tableName = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/\s+/g, "_")
        .replace(/[^a-zA-Z0-9_]/g, "");

      // Load table using service
      await loadTable(tableName, dataArray, file.name);

      // Add to loaded tables if not already present
      if (!loadedTables.includes(tableName)) {
        loadedTables = [...loadedTables, tableName];
      }

      // Select the newly loaded table
      selectedTable = tableName;
      await loadTableSchema();
      loading = false;
    } catch (e) {
      error = "Failed to load JSON file: " + e.message;
      loading = false;
    }
  }

  async function handleFileUpload(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    for (const file of files) {
      await processJsonFile(file);
    }
  }

  // Drag and drop handlers
  let dragCounter = 0; // Track drag enter/leave to handle nested elements

  function handleDragEnter(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragCounter++;

    // Check if files are being dragged
    if (e.dataTransfer?.types.includes("Files")) {
      isDraggingOver = true;
    }
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "copy";
    }
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragCounter--;

    // Only hide overlay when we've left all nested elements
    if (dragCounter === 0) {
      isDraggingOver = false;
    }
  }

  async function handleDrop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    isDraggingOver = false;
    dragCounter = 0;

    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type === "application/json" || file.name.endsWith(".json")) {
        await processJsonFile(file);
      }
    }
  }

  async function executeQuery() {
    if (!isInitialized() || !selectedTable) {
      error = "Please load a table first";
      return;
    }

    try {
      loading = true;
      error = null;
      showResults = true;

      const result = await dbExecuteQuery($sqlQuery);
      queryResult = result.data;
      queryTime = result.executionTime.toFixed(3);

      loading = false;
    } catch (e) {
      error = e.message || "Query execution failed";
      loading = false;
      showResults = true;
    }
  }

  async function loadTableSchema() {
    if (!isInitialized() || !selectedTable) return;
    try {
      const schema = await getTableSchema(selectedTable);
      tableSchemas = { ...tableSchemas, [selectedTable]: schema };
    } catch (e) {
      console.error("Failed to load schema:", e);
    }
  }

  function downloadResults() {
    if (!queryResult) return;

    // Custom replacer to handle BigInt serialization
    const dataStr = JSON.stringify(
      queryResult,
      (key, value) => {
        // Convert BigInt to string or number
        if (typeof value === "bigint") {
          // For values that fit in Number range, convert to number
          if (value <= Number.MAX_SAFE_INTEGER && value >= Number.MIN_SAFE_INTEGER) {
            return Number(value);
          }
          // For larger values, convert to string to preserve precision
          return value.toString();
        }
        return value;
      },
      2
    );
    
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "query-results.json";
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

<div class="flex flex-col h-screen bg-gray-900 text-gray-100">
  <!-- Top Navigation Bar -->
  <TopNav />

  <!-- Main Content Area -->
  <div class="flex flex-1 overflow-hidden">
    <!-- Left Sidebar - Database Explorer -->
    <Sidebar
      dbInitialized={$dbInitialized}
      loading={isLoading}
      {jsonData}
      {loadedTables}
      {selectedTable}
      {tableSchemas}
      {isDraggingOver}
      onTableSelect={async (table) => {
        selectedTable = table;
        await loadTableSchema();
      }}
      onFileUpload={handleFileUpload}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    />

    <!-- Center - Query Editor and Results -->
    <main class="flex-1 flex flex-col overflow-hidden">
      <!-- Query Editor -->
      <QueryEditor
        loading={isLoading}
        {jsonData}
        {loadedTables}
        {tableSchemas}
        onExecuteQuery={executeQuery}
      />

      <!-- Results Area -->
      <ResultArea
        {queryResult}
        {error}
        {showResults}
        {queryTime}
        {jsonData}
        onDownloadResults={downloadResults}
      />
    </main>
  </div>
</div>
