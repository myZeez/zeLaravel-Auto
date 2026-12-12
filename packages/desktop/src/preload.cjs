const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("zeDesktop", {
  getAppMeta: () => ipcRenderer.invoke("app:meta"),
  pickFolder: (title) => ipcRenderer.invoke("dialog:pickFolder", title),
  openFolder: (targetPath) => ipcRenderer.invoke("shell:openFolder", targetPath),
  openExternal: (url) => ipcRenderer.invoke("shell:openExternal", url),

  inspectProject: (dirPath) => ipcRenderer.invoke("project:inspect", dirPath),
  initProject: (dirPath) => ipcRenderer.invoke("project:init", dirPath),
  createProject: (payload) => ipcRenderer.invoke("project:create", payload),
  loadBlueprint: (projectRoot) => ipcRenderer.invoke("blueprint:load", projectRoot),
  checkBlueprintTarget: (parentDir, projectName) =>
    ipcRenderer.invoke("blueprint:checkTarget", parentDir, projectName),
  buildBlueprint: (blueprint) => ipcRenderer.invoke("blueprint:build", blueprint),
  onBlueprintProgress: (cb) => {
    const listener = (_e, step) => cb(step);
    ipcRenderer.on("blueprint:progress", listener);
    return () => ipcRenderer.removeListener("blueprint:progress", listener);
  },
  runMigrate: (projectRoot) => ipcRenderer.invoke("project:runMigrate", projectRoot),
  serverStatus: () => ipcRenderer.invoke("server:status"),
  startServer: (projectRoot, port) => ipcRenderer.invoke("server:start", projectRoot, port),
  stopServer: () => ipcRenderer.invoke("server:stop"),

  listInventory: (projectRoot) => ipcRenderer.invoke("inventory:list", projectRoot),
  planInstall: (projectRoot, inventoryId) =>
    ipcRenderer.invoke("inventory:plan", projectRoot, inventoryId),
  installInventory: (projectRoot, inventoryId, opts) =>
    ipcRenderer.invoke("inventory:install", projectRoot, inventoryId, opts),
  removeInventory: (projectRoot, inventoryId, opts) =>
    ipcRenderer.invoke("inventory:remove", projectRoot, inventoryId, opts),

  generateCrud: (projectRoot, payload) =>
    ipcRenderer.invoke("generator:crud", projectRoot, payload),
  generateComponent: (projectRoot, name, variantsCsv, force) =>
    ipcRenderer.invoke("generator:component", projectRoot, name, variantsCsv, force),

  inspectDatabase: (projectRoot) => ipcRenderer.invoke("db:inspect", projectRoot),
  createTable: (projectRoot, tableName, columnsSpec, softDeletes) =>
    ipcRenderer.invoke("db:createTable", projectRoot, tableName, columnsSpec, softDeletes),
  addRelation: (projectRoot, payload) =>
    ipcRenderer.invoke("db:addRelation", projectRoot, payload),

  listPages: (projectRoot) => ipcRenderer.invoke("page:list", projectRoot),
  createPage: (projectRoot, name, layout, route) =>
    ipcRenderer.invoke("page:create", projectRoot, name, layout, route),
  addPageSection: (projectRoot, pageId, componentId) =>
    ipcRenderer.invoke("page:addSection", projectRoot, pageId, componentId),
  removePageSection: (projectRoot, pageId, componentId) =>
    ipcRenderer.invoke("page:removeSection", projectRoot, pageId, componentId),
  buildPage: (projectRoot, pageId, force) =>
    ipcRenderer.invoke("page:build", projectRoot, pageId, force),

  listThemes: (projectRoot) => ipcRenderer.invoke("theme:list", projectRoot),
  applyTheme: (projectRoot, themeId) =>
    ipcRenderer.invoke("theme:apply", projectRoot, themeId),
  createTheme: (projectRoot, name, primary, secondary) =>
    ipcRenderer.invoke("theme:create", projectRoot, name, primary, secondary),

  runDoctor: (projectRoot) => ipcRenderer.invoke("doctor:run", projectRoot),
});
