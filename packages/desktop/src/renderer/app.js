import { initProjectStudio } from "./studio.js";

const api = window.zeDesktop;

const state = {
  projectPath: localStorage.getItem("ze:lastProject") || null,
  projectData: null,
  inventory: [],
  filterType: "all",
  searchQuery: "",
  pages: [],
  selectedPageId: null,
  appMeta: null,
  pendingPlanInventoryId: null,
  crudFields: [
    { name: "name", type: "string", required: true },
    { name: "price", type: "decimal", required: true },
    { name: "description", type: "text", required: false },
  ],
};

const THEME_COLORS = {
  "theme.default": "#2563EB",
  "theme.emerald": "#059669",
  "theme.violet": "#7C3AED",
  "theme.slate": "#334155",
  "theme.rose": "#E11D48",
  "theme.amber": "#D97706",
};

function $(id) {
  return document.getElementById(id);
}

function logActivity(message) {
  const box = $("activity-log");
  const stamp = new Date().toLocaleTimeString();
  const next = `[${stamp}] ${message}`;
  box.textContent = box.textContent === "Ready." ? next : `${next}\n${box.textContent}`;
}

function showBanner(message, variant = "success") {
  const el = $("status-banner");
  el.className = `status-banner ${variant}`;
  $("status-banner-text").textContent = message;
  el.classList.remove("hidden");
  logActivity(`[${variant.toUpperCase()}] ${message}`);
}

function unwrap(response) {
  if (!response) throw new Error("No response from desktop backend.");
  if (!response.ok) {
    const err = response.error || {};
    const prefix = err.code ? `[${err.code}] ` : "";
    const msg = `${prefix}${err.message || "Operation failed."}`;
    throw new Error(err.resolution ? `${msg} — ${err.resolution}` : msg);
  }
  return response.data;
}

function requireProject() {
  if (!state.projectPath) {
    showBanner("Open or create a Laravel project first.", "warn");
    switchView("workspace");
    return false;
  }
  return true;
}

function switchView(viewName) {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    const active = btn.dataset.view === viewName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${viewName}`);
  });

  if (viewName === "inventory") refreshInventory();
  if (viewName === "database" && state.projectPath) refreshDatabase();
  if (viewName === "pages" && state.projectPath) refreshPages();
  if (viewName === "themes") refreshThemes();
  if (viewName === "doctor") runDoctor();
}

let studioHandle = null;

async function loadProject(dirPath) {
  if (!dirPath) return;
  try {
    const data = unwrap(await api.inspectProject(dirPath));
    state.projectPath = data.detected.root;
    state.projectData = data;
    localStorage.setItem("ze:lastProject", state.projectPath);
    renderWorkspace();
    await refreshInventory();
    if (studioHandle) {
      await studioHandle.loadFromProject(state.projectPath);
    }
    logActivity(`Loaded Laravel project: ${data.detected.name} (${data.detected.root})`);
  } catch (err) {
    showBanner(err.message, "error");
  }
}

function renderWorkspace() {
  const data = state.projectData;
  const hasProject = Boolean(data);

  $("btn-open-explorer").disabled = !hasProject;
  $("btn-refresh-project").disabled = !hasProject;
  $("btn-run-migrate").disabled = !hasProject;
  $("btn-toggle-server").disabled = !hasProject;
  $("workspace-empty").classList.toggle("hidden", hasProject);
  $("workspace-dashboard").classList.toggle("hidden", !hasProject);

  if (!hasProject) {
    $("active-project-name").textContent = "No project open";
    $("active-project-path").textContent = "Open or create a Laravel 12 folder";
    return;
  }

  const d = data.detected;
  const meta = data.metadata;
  $("active-project-name").textContent = meta?.project_name || d.name;
  $("active-project-path").textContent = d.root;

  $("init-callout").classList.toggle("hidden", d.isInitialized);

  $("stat-laravel").textContent = `Laravel ${meta?.framework?.version || d.laravelVersion}`;
  $("stat-php").textContent = `PHP ${meta?.php || d.phpVersion}`;

  const installedEntries = Object.entries(data.installed || {});
  $("stat-installed").textContent = String(installedEntries.length);
  $("stat-theme").textContent = `Theme: ${meta?.theme || "blue"}`;

  $("stat-files").textContent = String(data.audit.total);
  const issues = data.audit.modifiedCount + data.audit.missingCount;
  $("stat-conflicts").textContent =
    issues === 0
      ? "All intact"
      : `${data.audit.modifiedCount} modified, ${data.audit.missingCount} missing`;

  $("stat-db").textContent = meta?.database?.driver || d.databaseDriver;
  $("stat-frontend").textContent = `${d.frontendCss} ${d.frontendCssVersion} + ${d.frontendJs}`;

  const tbody = $("installed-tbody");
  if (installedEntries.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="muted center">No inventories installed yet. Open Inventory Store to install components or modules.</td></tr>';
    return;
  }

  tbody.innerHTML = "";
  for (const [id, rec] of installedEntries) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><code>${escapeHtml(id)}</code></td>
      <td>${escapeHtml(rec.type || "inventory")}</td>
      <td>v${escapeHtml(rec.version)}</td>
      <td>${escapeHtml(rec.installed_at || "—")}</td>
      <td><button type="button" class="btn btn-sm btn-outline" data-remove-id="${escapeHtml(id)}">Remove</button></td>
    `;
    tbody.appendChild(tr);
  }

  tbody.querySelectorAll("[data-remove-id]").forEach((btn) => {
    btn.addEventListener("click", () => handleRemoveInventory(btn.dataset.removeId));
  });
}

async function refreshInventory() {
  try {
    state.inventory = unwrap(await api.listInventory(state.projectPath));
    $("inventory-count-badge").textContent = String(state.inventory.length);
    renderInventoryGrid();
    populateSectionPicker();
  } catch (err) {
    showBanner(err.message, "error");
  }
}

function renderInventoryGrid() {
  const grid = $("inventory-grid");
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = state.inventory.filter(({ manifest }) => {
    if (state.filterType !== "all" && manifest.type !== state.filterType) return false;
    if (!q) return true;
    return (
      manifest.id.toLowerCase().includes(q) ||
      manifest.name.toLowerCase().includes(q) ||
      manifest.description.toLowerCase().includes(q) ||
      (manifest.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  grid.innerHTML = "";
  if (filtered.length === 0) {
    grid.innerHTML = '<div class="muted">No matching inventory items.</div>';
    return;
  }

  for (const item of filtered) {
    const m = item.manifest;
    const depsCount =
      (m.dependencies?.inventory?.length || 0) + (m.dependencies?.capabilities?.length || 0);
    const card = document.createElement("article");
    card.className = "inv-card";
    card.innerHTML = `
      <div class="inv-top">
        <span class="inv-id">${escapeHtml(m.id)}</span>
        <span class="badge ${item.installed ? "installed" : ""}">${
      item.installed ? "Installed" : escapeHtml(m.type)
    }</span>
      </div>
      <div class="inv-title">${escapeHtml(m.name)} <span class="muted" style="font-weight:400;">v${escapeHtml(m.version)}</span></div>
      <div class="inv-desc">${escapeHtml(m.description)}</div>
      <div class="inv-meta">Files: ${m.files.length} · Deps: ${depsCount} · Tables: ${m.database?.tables?.length || 0}</div>
      <div class="inv-actions">
        <button type="button" class="btn btn-sm btn-outline" data-preview="${escapeHtml(m.id)}">Preview Plan</button>
        ${
          item.installed
            ? `<button type="button" class="btn btn-sm btn-outline" data-remove="${escapeHtml(m.id)}">Remove</button>`
            : `<button type="button" class="btn btn-sm btn-primary" data-install="${escapeHtml(m.id)}">Install</button>`
        }
      </div>
    `;
    grid.appendChild(card);
  }

  grid.querySelectorAll("[data-preview]").forEach((btn) => {
    btn.addEventListener("click", () => openInstallPlanModal(btn.dataset.preview));
  });
  grid.querySelectorAll("[data-install]").forEach((btn) => {
    btn.addEventListener("click", () => openInstallPlanModal(btn.dataset.install));
  });
  grid.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => handleRemoveInventory(btn.dataset.remove));
  });
}

async function openInstallPlanModal(inventoryId) {
  if (!requireProject()) return;
  try {
    const plan = unwrap(await api.planInstall(state.projectPath, inventoryId));
    state.pendingPlanInventoryId = inventoryId;
    $("dialog-plan-title").textContent = `Installation Preview — ${inventoryId}`;

    const depHtml = plan.orderedIds
      .map((d) => `<li>${escapeHtml(d.id)} (v${escapeHtml(d.version)})</li>`)
      .join("");
    const fileHtml = plan.files
      .map(
        (f) =>
          `<li>${escapeHtml(f.destination)} <span class="muted">[${escapeHtml(f.conflictState)}]</span></li>`
      )
      .join("");
    const migHtml = plan.migrations
      .map(
        (m) =>
          `<li>${escapeHtml(m.destination)}${m.skippedExisting ? " (exists, skipped)" : ""}</li>`
      )
      .join("");

    $("plan-body").innerHTML = `
      <div><strong>Install Order (${plan.orderedIds.length}):</strong><ul class="plan-list">${depHtml}</ul></div>
      ${
        plan.alreadyInstalled.length
          ? `<div class="muted">Already installed (reused): ${escapeHtml(plan.alreadyInstalled.join(", "))}</div>`
          : ""
      }
      <div><strong>Files to Write (${plan.files.length}):</strong><ul class="plan-list">${fileHtml || "<li>None</li>"}</ul></div>
      ${migHtml ? `<div><strong>Migrations (not auto-executed):</strong><ul class="plan-list">${migHtml}</ul></div>` : ""}
      ${plan.routes.length ? `<div><strong>Modular Routes:</strong> <code>${escapeHtml(plan.routes.join(", "))}</code></div>` : ""}
      ${plan.conflictsCount > 0 ? `<div style="color:var(--warn)"><strong>Warning:</strong> ${plan.conflictsCount} file conflict(s) detected.</div>` : ""}
    `;

    $("plan-force").checked = false;
    $("plan-force-wrap").classList.toggle("hidden", plan.conflictsCount === 0);
    $("dialog-install-plan").showModal();
  } catch (err) {
    showBanner(err.message, "error");
  }
}

async function confirmInstallFromModal() {
  const id = state.pendingPlanInventoryId;
  if (!id || !requireProject()) return;
  const force = $("plan-force").checked;
  const dialogEl = $("dialog-install-plan");
  try {
    const res = unwrap(await api.installInventory(state.projectPath, id, { force }));
    dialogEl.close("installed");
    const migNote =
      res.generatedMigrations.length > 0
        ? ` Generated ${res.generatedMigrations.length} migration(s) — run php artisan migrate when ready.`
        : "";
    showBanner(
      `Installed ${res.installedIds.join(", ")} (${res.writtenFiles.length} file(s)).${migNote}`,
      "success"
    );
    await loadProject(state.projectPath);
  } catch (err) {
    showBanner(err.message, "error");
  }
}

async function handleRemoveInventory(inventoryId) {
  if (!requireProject()) return;
  try {
    const res = unwrap(await api.removeInventory(state.projectPath, inventoryId));
    showBanner(
      `Removed ${inventoryId} (${res.removedFiles.length} removed, ${res.preservedFiles.length} preserved).`,
      "success"
    );
    await loadProject(state.projectPath);
  } catch (err) {
    showBanner(err.message, "error");
  }
}

/* CRUD Dynamic Field Rows */
function renderCrudFields() {
  const container = $("crud-fields-list");
  const types = state.appMeta?.columnTypes || [
    "string",
    "text",
    "integer",
    "decimal",
    "boolean",
    "date",
    "timestamp",
  ];
  container.innerHTML = "";

  state.crudFields.forEach((field, idx) => {
    const row = document.createElement("div");
    row.className = "dyn-field-item";
    row.innerHTML = `
      <input type="text" value="${escapeHtml(field.name)}" placeholder="field_name" data-idx="${idx}" data-prop="name" />
      <select data-idx="${idx}" data-prop="type">
        ${types
          .filter((t) => !["id", "timestamps", "softDeletes"].includes(t))
          .map(
            (t) =>
              `<option value="${t}" ${field.type === t ? "selected" : ""}>${t}</option>`
          )
          .join("")}
      </select>
      <label class="inline-check"><input type="checkbox" ${field.required ? "checked" : ""} data-idx="${idx}" data-prop="required" /> Req</label>
      <button type="button" class="btn btn-sm btn-ghost" data-del-field="${idx}" aria-label="Remove field">&times;</button>
    `;
    container.appendChild(row);
  });

  container.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("change", () => {
      const idx = Number(el.dataset.idx);
      const prop = el.dataset.prop;
      state.crudFields[idx][prop] = prop === "required" ? el.checked : el.value;
    });
  });

  container.querySelectorAll("[data-del-field]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.crudFields.splice(Number(btn.dataset.delField), 1);
      renderCrudFields();
    });
  });
}

function buildFieldsSpecFromState() {
  return state.crudFields
    .filter((f) => f.name.trim())
    .map((f) => `${f.name.trim()}:${f.type}${f.required ? "" : ":nullable"}`)
    .join(",");
}

async function runCrudGenerator(dryRun) {
  if (!requireProject()) return;
  const resourceName = $("crud-name").value.trim();
  if (!resourceName) {
    showBanner("Enter a resource name (e.g. Product).", "warn");
    return;
  }
  try {
    const res = unwrap(
      await api.generateCrud(state.projectPath, {
        resourceName,
        fieldsSpec: buildFieldsSpecFromState(),
        api: $("crud-api").value === "api",
        generateModel: $("crud-gen-model").checked,
        generateController: $("crud-gen-controller").checked,
        generateViews: $("crud-gen-views").checked,
        generateRoutes: $("crud-gen-routes").checked,
        generateMigration: $("crud-gen-migration").checked,
        force: $("crud-force").checked,
        dryRun,
      })
    );
    $("generator-output").textContent = JSON.stringify(res, null, 2);
    showBanner(
      dryRun
        ? `Dry-run complete: ${res.createdFiles.length} file(s) planned.`
        : `Generated CRUD "${resourceName}" (${res.createdFiles.length} file(s)).`,
      "success"
    );
    if (!dryRun) await loadProject(state.projectPath);
  } catch (err) {
    showBanner(err.message, "error");
  }
}

/* Database View */
async function refreshDatabase() {
  if (!state.projectPath) return;
  try {
    const data = unwrap(await api.inspectDatabase(state.projectPath));
    const tBody = $("db-tables-tbody");
    tBody.innerHTML =
      data.tables.length === 0
        ? '<tr><td colspan="3" class="muted center">No create-table migrations detected.</td></tr>'
        : data.tables
            .map(
              (t) => `
          <tr>
            <td><strong>${escapeHtml(t.name)}</strong><div class="muted" style="font-size:11px;">${escapeHtml(t.migrationFile)}</div></td>
            <td>${escapeHtml(t.columns.map((c) => `${c.name}:${c.type}`).join(", "))}</td>
            <td>${escapeHtml(t.foreignKeys.join(", ") || "—")}</td>
          </tr>`
            )
            .join("");

    const mBody = $("db-models-tbody");
    mBody.innerHTML =
      data.models.length === 0
        ? '<tr><td colspan="3" class="muted center">No Eloquent models detected.</td></tr>'
        : data.models
            .map(
              (m) => `
          <tr>
            <td><strong>${escapeHtml(m.name)}</strong></td>
            <td>${escapeHtml(m.fillable.join(", ") || "—")}</td>
            <td>${escapeHtml(m.relationships.map((r) => `${r.name}(): ${r.type}`).join(", ") || "—")}</td>
          </tr>`
            )
            .join("");
  } catch (err) {
    showBanner(err.message, "error");
  }
}

/* Page Builder View */
function populateSectionPicker() {
  const picker = $("page-section-picker");
  const sections = state.inventory.filter((i) => i.manifest.type === "section");
  picker.innerHTML = sections
    .map(
      (s) =>
        `<option value="${escapeHtml(s.manifest.id)}">${escapeHtml(s.manifest.id)} — ${escapeHtml(s.manifest.name)}</option>`
    )
    .join("");
}

async function refreshPages() {
  if (!state.projectPath) return;
  try {
    state.pages = unwrap(await api.listPages(state.projectPath));
    const list = $("pages-list");
    if (state.pages.length === 0) {
      list.innerHTML = '<p class="muted">No page configurations yet. Create one above.</p>';
      $("page-editor").classList.add("hidden");
      $("btn-build-page").classList.add("hidden");
      return;
    }

    list.innerHTML = "";
    for (const p of state.pages) {
      const div = document.createElement("div");
      div.className = `stack-item clickable ${state.selectedPageId === p.id ? "selected" : ""}`;
      div.innerHTML = `
        <div>
          <strong>${escapeHtml(p.name)}</strong> <code>${escapeHtml(p.route || "/" + p.id)}</code>
          <div class="muted" style="font-size:12px;">${escapeHtml(p.layout)} · ${p.sections.length} section(s)</div>
        </div>
        <span class="badge">Edit</span>
      `;
      div.addEventListener("click", () => selectPage(p.id));
      list.appendChild(div);
    }

    if (state.selectedPageId) {
      const current = state.pages.find((p) => p.id === state.selectedPageId);
      if (current) renderSelectedPage(current);
    }
  } catch (err) {
    showBanner(err.message, "error");
  }
}

function selectPage(pageId) {
  state.selectedPageId = pageId;
  const page = state.pages.find((p) => p.id === pageId);
  if (page) renderSelectedPage(page);
  refreshPages();
}

function renderSelectedPage(page) {
  $("selected-page-title").textContent = `Page: ${page.name} (${page.id})`;
  $("page-editor").classList.remove("hidden");
  $("btn-build-page").classList.remove("hidden");

  const list = $("page-sections-list");
  if (page.sections.length === 0) {
    list.innerHTML = '<p class="muted">No sections added yet. Pick a section above and click Add Section.</p>';
    return;
  }

  list.innerHTML = "";
  page.sections.forEach((sec, idx) => {
    const item = document.createElement("div");
    item.className = "stack-item";
    item.innerHTML = `
      <div><strong>${idx + 1}.</strong> <code>${escapeHtml(sec.component)}</code></div>
      <button type="button" class="btn btn-sm btn-outline" data-rem-sec="${escapeHtml(sec.component)}">Remove</button>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll("[data-rem-sec]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        unwrap(await api.removePageSection(state.projectPath, page.id, btn.dataset.remSec));
        showBanner(`Removed section ${btn.dataset.remSec}`, "success");
        await refreshPages();
      } catch (err) {
        showBanner(err.message, "error");
      }
    });
  });
}

/* Themes View */
async function refreshThemes() {
  try {
    const themes = unwrap(await api.listThemes(state.projectPath));
    const currentTheme = state.projectData?.metadata?.theme || "theme.default";
    const grid = $("theme-grid");
    grid.innerHTML = "";

    for (const t of themes) {
      const color = THEME_COLORS[t.id] || "#0F766E";
      const isCurrent = currentTheme === t.id || `theme.${currentTheme}` === t.id;
      const card = document.createElement("div");
      card.className = "theme-card";
      card.innerHTML = `
        <div class="theme-swatch" style="background:${escapeHtml(color)}"></div>
        <div class="inv-top">
          <strong>${escapeHtml(t.name)}</strong>
          <span class="badge ${isCurrent ? "installed" : ""}">${isCurrent ? "Active" : escapeHtml(t.source)}</span>
        </div>
        <div class="muted" style="font-size:12px;"><code>${escapeHtml(t.id)}</code></div>
        <button type="button" class="btn btn-sm ${isCurrent ? "btn-outline" : "btn-primary"}" data-apply-theme="${escapeHtml(t.id)}">
          ${isCurrent ? "Re-apply Theme" : "Apply Theme"}
        </button>
      `;
      grid.appendChild(card);
    }

    grid.querySelectorAll("[data-apply-theme]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!requireProject()) return;
        try {
          const res = unwrap(await api.applyTheme(state.projectPath, btn.dataset.applyTheme));
          showBanner(`Applied theme "${res.theme.name}" -> ${res.cssPath}`, "success");
          await loadProject(state.projectPath);
          await refreshThemes();
        } catch (err) {
          showBanner(err.message, "error");
        }
      });
    });
  } catch (err) {
    showBanner(err.message, "error");
  }
}

/* Doctor View */
async function runDoctor() {
  try {
    const res = unwrap(await api.runDoctor(state.projectPath));
    const grid = $("doctor-grid");
    grid.innerHTML = res.checks
      .map(
        (c) => `
      <div class="doctor-card">
        <div class="inv-top">
          <strong>${escapeHtml(c.name)}</strong>
          <span class="badge ${escapeHtml(c.status)}">${escapeHtml(c.status.toUpperCase())}</span>
        </div>
        <div class="muted" style="font-size:13px;">${escapeHtml(c.message)}</div>
      </div>`
      )
      .join("");
    logActivity(`Doctor diagnostics completed (${res.checks.length} checks).`);
  } catch (err) {
    showBanner(err.message, "error");
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* Wire Events */
async function bootstrap() {
  state.appMeta = unwrap(await api.getAppMeta());
  $("app-version").textContent = `v${state.appMeta.version} · ${state.appMeta.platform}`;

  // Populate relationship select
  const relSelect = $("rel-type");
  relSelect.innerHTML = state.appMeta.relationshipTypes
    .map((r) => `<option value="${r}">${r}</option>`)
    .join("");

  renderCrudFields();

  // Navigation
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Appearance toggle
  $("btn-toggle-appearance").addEventListener("click", () => {
    const root = document.documentElement;
    const current = root.getAttribute("data-appearance");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = current === "dark" ? "light" : current === "light" ? "dark" : prefersDark ? "light" : "dark";
    root.setAttribute("data-appearance", next);
  });

  $("btn-close-banner").addEventListener("click", () => {
    $("status-banner").classList.add("hidden");
  });

  // Native <dialog> close buttons & returnValue reset
  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.addEventListener("close", () => {
      dlg.returnValue = "";
    });
    dlg.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => dlg.close("cancel"));
    });
  });

  // Folder picker buttons
  const pickExistingProject = async () => {
    const folder = unwrap(await api.pickFolder("Select Laravel Project Folder"));
    if (folder) await loadProject(folder);
  };
  $("btn-pick-project").addEventListener("click", pickExistingProject);
  $("btn-empty-open").addEventListener("click", pickExistingProject);

  // Project Studio (Full-Stack Setup + Visual Builder)
  const studioApi = initProjectStudio({
    api,
    unwrap,
    showBanner,
    logActivity,
    escapeHtml,
    onProjectBuilt: async (projectPath) => {
      await loadProject(projectPath);
    },
  });
  studioHandle = studioApi;

  // Open Studio buttons
  const openStudio = () => {
    switchView("studio");
    studioApi.setStep(1);
  };
  $("btn-open-studio-new").addEventListener("click", openStudio);
  $("btn-empty-create").addEventListener("click", openStudio);

  // Server start/stop & manual migrate in Workspace
  const updateServerButton = async () => {
    try {
      const status = unwrap(await api.serverStatus());
      const btn = $("btn-toggle-server");
      btn.textContent = status.running ? "Stop Server (8000)" : "Start Server (8000)";
      btn.dataset.running = status.running ? "1" : "0";
    } catch {
      // ignore
    }
  };

  $("btn-toggle-server").addEventListener("click", async () => {
    if (!requireProject()) return;
    const isRunning = $("btn-toggle-server").dataset.running === "1";
    try {
      if (isRunning) {
        unwrap(await api.stopServer());
        showBanner("Stopped Laravel dev server.", "success");
      } else {
        const res = unwrap(await api.startServer(state.projectPath, 8000));
        showBanner(`Laravel dev server running at ${res.url}`, "success");
      }
      await updateServerButton();
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  $("btn-run-migrate").addEventListener("click", async () => {
    if (!requireProject()) return;
    const btn = $("btn-run-migrate");
    btn.disabled = true;
    btn.textContent = "Migrating...";
    try {
      const res = unwrap(await api.runMigrate(state.projectPath));
      showBanner(res.output || "Migrations & seeders completed!", "success");
      await loadProject(state.projectPath);
    } catch (err) {
      showBanner(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Run Migrate & Seed";
    }
  });

  // Workspace actions
  $("btn-open-explorer").addEventListener("click", async () => {
    if (state.projectPath) await api.openFolder(state.projectPath);
  });
  $("btn-refresh-project").addEventListener("click", () => loadProject(state.projectPath));
  $("btn-init-project").addEventListener("click", async () => {
    if (!requireProject()) return;
    try {
      unwrap(await api.initProject(state.projectPath));
      showBanner("Initialized .zeleravel/ metadata directory.", "success");
      await loadProject(state.projectPath);
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  // Inventory search & filters
  $("inventory-search").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderInventoryGrid();
  });
  $("inventory-filters").querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      $("inventory-filters").querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.filterType = chip.dataset.type;
      renderInventoryGrid();
    });
  });

  $("btn-confirm-install").addEventListener("click", confirmInstallFromModal);

  // CRUD & Component generators
  $("btn-add-crud-field").addEventListener("click", () => {
    state.crudFields.push({ name: "", type: "string", required: true });
    renderCrudFields();
  });
  $("btn-crud-dryrun").addEventListener("click", () => runCrudGenerator(true));
  $("form-crud").addEventListener("submit", (e) => {
    e.preventDefault();
    runCrudGenerator(false);
  });

  $("form-component").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!requireProject()) return;
    try {
      const res = unwrap(
        await api.generateComponent(
          state.projectPath,
          $("comp-name").value.trim(),
          $("comp-variants").value.trim(),
          true
        )
      );
      $("generator-output").textContent = JSON.stringify(res, null, 2);
      showBanner(`Generated component: ${res.createdFiles.join(", ")}`, "success");
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  // Database forms
  $("btn-refresh-db").addEventListener("click", refreshDatabase);
  $("form-db-table").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!requireProject()) return;
    try {
      const res = unwrap(
        await api.createTable(
          state.projectPath,
          $("db-table-name").value.trim(),
          $("db-table-columns").value.trim(),
          $("db-table-softdeletes").checked
        )
      );
      showBanner(`Migration generated: ${res.migration}`, "success");
      await refreshDatabase();
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  $("form-db-relation").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!requireProject()) return;
    try {
      const res = unwrap(
        await api.addRelation(state.projectPath, {
          modelA: $("rel-model-a").value.trim(),
          type: $("rel-type").value,
          modelB: $("rel-model-b").value.trim(),
          foreignKey: $("rel-fk").value.trim() || undefined,
        })
      );
      showBanner(
        res.added
          ? `Injected ${res.methodName}() into ${res.file}`
          : `Method ${res.methodName}() already exists in ${res.file}`,
        "success"
      );
      await refreshDatabase();
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  // Page Builder forms
  $("btn-refresh-pages").addEventListener("click", refreshPages);
  $("form-page-create").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!requireProject()) return;
    try {
      const created = unwrap(
        await api.createPage(
          state.projectPath,
          $("page-name").value.trim(),
          $("page-layout").value,
          $("page-route").value.trim() || undefined
        )
      );
      state.selectedPageId = created.id;
      showBanner(`Page configuration "${created.id}" created.`, "success");
      await refreshPages();
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  $("btn-add-page-section").addEventListener("click", async () => {
    if (!requireProject() || !state.selectedPageId) return;
    try {
      const compId = $("page-section-picker").value;
      unwrap(await api.addPageSection(state.projectPath, state.selectedPageId, compId));
      showBanner(`Added section ${compId} to ${state.selectedPageId}`, "success");
      await refreshPages();
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  $("btn-build-page").addEventListener("click", async () => {
    if (!requireProject() || !state.selectedPageId) return;
    try {
      const res = unwrap(await api.buildPage(state.projectPath, state.selectedPageId, true));
      showBanner(`Built ${res.bladePath} + ${res.controllerPath}`, "success");
      await loadProject(state.projectPath);
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  // Custom theme form
  $("form-custom-theme").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!requireProject()) return;
    try {
      const created = unwrap(
        await api.createTheme(
          state.projectPath,
          $("custom-theme-name").value.trim(),
          $("custom-theme-primary").value
        )
      );
      unwrap(await api.applyTheme(state.projectPath, created.theme.id));
      showBanner(`Created and applied custom theme "${created.theme.name}".`, "success");
      await loadProject(state.projectPath);
      await refreshThemes();
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  // Doctor & Log actions
  $("btn-run-doctor").addEventListener("click", runDoctor);
  $("btn-clear-log").addEventListener("click", () => {
    $("activity-log").textContent = "Ready.";
  });

  // Initial loads
  await refreshInventory();
  if (state.projectPath) {
    try {
      await loadProject(state.projectPath);
    } catch {
      state.projectPath = null;
      localStorage.removeItem("ze:lastProject");
    }
  }
}

bootstrap();
