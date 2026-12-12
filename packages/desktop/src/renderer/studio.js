const PHOTO_PRESETS = [
  { label: "Modern Office", url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80" },
  { label: "Architecture", url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80" },
  { label: "Analytics", url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80" },
  { label: "Workspace", url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80" },
  { label: "Engineering", url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80" },
  { label: "Nature Peak", url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80" },
];

function slugSnake(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function singular(word) {
  const s = slugSnake(word);
  if (s.endsWith("ies")) return s.slice(0, -3) + "y";
  if (s.endsWith("s") && !s.endsWith("ss")) return s.slice(0, -1);
  return s;
}

function createLandingBlock(type) {
  const uid = `${type}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "hero-full-image":
      return {
        id: uid,
        type,
        visible: true,
        title: "Build Modern Laravel Apps Faster",
        subtitle: "Full-image hero section controlled directly from your Admin Dashboard.",
        imageUrl: PHOTO_PRESETS[0].url,
        overlayOpacity: 55,
        align: "center",
        columns: 3,
        ctaText: "Explore Highlights",
        ctaHref: "#cards",
        secondaryCtaText: "Sign In",
        secondaryCtaHref: "/login",
        items: [],
      };
    case "hero-split":
      return {
        id: uid,
        type,
        visible: true,
        title: "Split Visual Hero",
        subtitle: "Showcase headline and photography side by side.",
        imageUrl: PHOTO_PRESETS[1].url,
        overlayOpacity: 0,
        align: "left",
        columns: 2,
        ctaText: "Get Started",
        ctaHref: "#cards",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [],
      };
    case "hero-minimal":
      return {
        id: uid,
        type,
        visible: true,
        title: "Simple. Fast. Modular.",
        subtitle: "Clean minimalist hero section.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "center",
        columns: 3,
        ctaText: "Learn More",
        ctaHref: "#cards",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [],
      };
    case "picture-cards":
      return {
        id: uid,
        type,
        visible: true,
        title: "Featured Products & Cards",
        subtitle: "Wire this block to a Database table (e.g. products) to display live rows!",
        imageUrl: "",
        overlayOpacity: 0,
        align: "left",
        columns: 3,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [
          { title: "Starter Kit", description: "Clean Laravel foundation.", imageUrl: PHOTO_PRESETS[2].url, tag: "Featured", value: "", linkText: "", linkUrl: "#" },
          { title: "Admin CMS", description: "Edit content live.", imageUrl: PHOTO_PRESETS[3].url, tag: "CMS", value: "", linkText: "", linkUrl: "#" },
          { title: "DB Relations", description: "Wired foreign keys.", imageUrl: PHOTO_PRESETS[4].url, tag: "SQL", value: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "feature-cards":
      return {
        id: uid,
        type,
        visible: true,
        title: "Core Services",
        subtitle: "Structured feature grid.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "left",
        columns: 3,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [
          { title: "Authentication", description: "Ready out of the box.", imageUrl: "", tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Dynamic CMS", description: "Admin controls landing page.", imageUrl: "", tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Auto Migrations", description: "Tables & foreign keys wired.", imageUrl: "", tag: "", value: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "stats-strip":
      return {
        id: uid,
        type,
        visible: true,
        title: "Metrics",
        subtitle: "",
        imageUrl: "",
        overlayOpacity: 0,
        align: "center",
        columns: 4,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [
          { title: "Users", value: "10K+", description: "Active Users", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
          { title: "Uptime", value: "99.9%", description: "Reliability", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
          { title: "Modules", value: "33+", description: "Ready Blocks", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
          { title: "Support", value: "24/7", description: "Live Help", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "gallery":
      return {
        id: uid,
        type,
        visible: true,
        title: "Photo Gallery",
        subtitle: "",
        imageUrl: "",
        overlayOpacity: 0,
        align: "left",
        columns: 3,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [
          { title: "Workspace", description: "", imageUrl: PHOTO_PRESETS[0].url, tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Architecture", description: "", imageUrl: PHOTO_PRESETS[1].url, tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Landscape", description: "", imageUrl: PHOTO_PRESETS[5].url, tag: "", value: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "latest-news":
      return {
        id: uid,
        type,
        visible: true,
        title: "Latest News",
        subtitle: "Displays articles from database.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "left",
        columns: 3,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [],
      };
    default:
      return {
        id: uid,
        type: "cta-banner",
        visible: true,
        title: "Ready to Launch?",
        subtitle: "Sign in to Admin Dashboard to manage users, content, and tables.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "center",
        columns: 3,
        ctaText: "Open Admin",
        ctaHref: "/admin",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [],
      };
  }
}

export function initProjectStudio({ api, unwrap, showBanner, logActivity, onProjectBuilt, escapeHtml }) {
  const $ = (id) => document.getElementById(id);

  const state = {
    step: 1,
    landingBlocks: [],
    tables: [],
    adminModules: [],
    wires: [],
    relations: [],
    selection: null, // { kind: 'landing'|'database'|'admin'|'wire', id }
    dragWire: null, // { sourceZone, sourceId, sourceSide, startX, startY, curX, curY }
    lastBuildResult: null,
    dirty: false,
    pendingConfirm: null, // { blueprint, isUpdateMode, targetPath }
  };

  function markDirty(isDirty = true) {
    state.dirty = isDirty;
    const badge = $("st-dirty-badge");
    if (badge) badge.classList.toggle("hidden", !isDirty);
  }

  function seedDefaultWorkspace() {
    const hero = createLandingBlock("hero-full-image");
    hero.id = "hero-main";
    const cards = createLandingBlock("picture-cards");
    cards.id = "showcase-cards";
    const cta = createLandingBlock("cta-banner");
    cta.id = "cta-bottom";

    state.landingBlocks = [hero, cards, cta];

    state.tables = [
      {
        id: "users",
        name: "users",
        label: "Users (Auth)",
        system: true,
        softDeletes: false,
        columns: [
          { name: "id", type: "id", nullable: false },
          { name: "name", type: "string", nullable: false },
          { name: "email", type: "string", nullable: false },
        ],
      },
      {
        id: "landing_sections",
        name: "landing_sections",
        label: "Landing CMS Sections",
        system: true,
        softDeletes: false,
        columns: [
          { name: "id", type: "id", nullable: false },
          { name: "section_key", type: "string", nullable: false },
          { name: "title", type: "string", nullable: true },
          { name: "image_url", type: "string", nullable: true },
        ],
      },
      {
        id: "categories",
        name: "categories",
        label: "Categories",
        system: false,
        softDeletes: false,
        columns: [
          { name: "id", type: "id", nullable: false },
          { name: "name", type: "string", nullable: false },
          { name: "slug", type: "string", nullable: false },
        ],
      },
      {
        id: "products",
        name: "products",
        label: "Products",
        system: false,
        softDeletes: false,
        columns: [
          { name: "id", type: "id", nullable: false },
          { name: "name", type: "string", nullable: false },
          { name: "price", type: "decimal", nullable: false },
          { name: "description", type: "text", nullable: true },
        ],
      },
    ];

    state.adminModules = [
      { id: "admin-kpi", type: "kpi-stats", title: "KPI Overview Cards", subtitle: "Live counts for users, CMS, & CRUDs", tableRef: null },
      { id: "admin-landing", type: "landing-cms", title: "Landing Page CMS", subtitle: "Edit hero photos, cards & visibility", tableRef: "landing_sections" },
      { id: "admin-users", type: "user-manager", title: "User Management", subtitle: "Add, inspect & delete users", tableRef: "users" },
      { id: "admin-products", type: "crud-manager", title: "Products CRUD", subtitle: "Manage products table", tableRef: "products" },
    ];

    state.relations = [
      {
        id: "rel-cat-prod",
        fromTable: "categories",
        toTable: "products",
        type: "hasMany",
        foreignKey: "category_id",
        onDelete: "cascade",
      },
    ];

    state.wires = [
      { id: "w-hero-cms", sourceZone: "landing", sourceId: "hero-main", targetZone: "database", targetId: "landing_sections", kind: "data-binding", label: "CMS Content" },
      { id: "w-cards-prod", sourceZone: "landing", sourceId: "showcase-cards", targetZone: "database", targetId: "products", kind: "data-binding", label: "Live Products" },
      { id: "w-rel-cat-prod", sourceZone: "database", sourceId: "categories", targetZone: "database", targetId: "products", kind: "relation", relationType: "hasMany", relationId: "rel-cat-prod", label: "1:N · category_id" },
      { id: "w-adm-cms", sourceZone: "database", sourceId: "landing_sections", targetZone: "admin", targetId: "admin-landing", kind: "admin-manage", label: "Admin CMS" },
      { id: "w-adm-usr", sourceZone: "database", sourceId: "users", targetZone: "admin", targetId: "admin-users", kind: "admin-manage", label: "Manage Users" },
      { id: "w-adm-prod", sourceZone: "database", sourceId: "products", targetZone: "admin", targetId: "admin-products", kind: "admin-manage", label: "Admin CRUD" },
    ];

    state.selection = { kind: "landing", id: "hero-main" };
  }

  function setStep(stepNum) {
    state.step = Number(stepNum);
    document.querySelectorAll("#studio-stepper .step-pill").forEach((pill) => {
      pill.classList.toggle("active", Number(pill.dataset.step) === state.step);
    });
    document.querySelectorAll(".studio-step").forEach((pane) => {
      pane.classList.toggle("active", pane.id === `studio-step-${state.step}`);
    });
    if (state.step === 2) {
      renderBoard();
      requestAnimationFrame(drawWires);
    }
    if (state.step === 3) renderSummary();
  }

  /* Helper: Find or auto-create a backing DB table for a Landing or Admin component
     so dragging a cable directly between TWO COMPONENTS automatically produces a DB Table Relation! */
  function ensureTableForComponent(zone, compId) {
    if (zone === "database") return compId;

    // 1. Check if this component is already wired to a DB table
    const existingWire = state.wires.find(
      (w) =>
        (w.sourceZone === zone && w.sourceId === compId && w.targetZone === "database") ||
        (w.targetZone === zone && w.targetId === compId && w.sourceZone === "database")
    );
    if (existingWire) {
      return existingWire.sourceZone === "database"
        ? existingWire.sourceId
        : existingWire.targetId;
    }

    // 2. Check Admin module's tableRef
    if (zone === "admin") {
      const mod = state.adminModules.find((m) => m.id === compId);
      if (mod?.tableRef && state.tables.some((t) => t.id === mod.tableRef)) {
        return mod.tableRef;
      }
      const newTableName = slugSnake(mod?.title || compId).replace(/_(manager|crud|cms)$/g, "") || "items";
      const plural = newTableName.endsWith("s") ? newTableName : `${newTableName}s`;
      ensureTableExists(plural, mod?.title || plural);
      if (mod) mod.tableRef = plural;
      addWireUnique({
        sourceZone: "database",
        sourceId: plural,
        targetZone: "admin",
        targetId: compId,
        kind: "admin-manage",
        label: "Admin CRUD",
      });
      return plural;
    }

    // 3. Landing component -> create a clean backing table & wire it
    const block = state.landingBlocks.find((b) => b.id === compId);
    const base = slugSnake(block?.title || block?.type || compId).split("_").slice(0, 2).join("_") || "items";
    const plural = base.endsWith("s") ? base : `${base}s`;
    ensureTableExists(plural, block?.title || plural);
    addWireUnique({
      sourceZone: "landing",
      sourceId: compId,
      targetZone: "database",
      targetId: plural,
      kind: "data-binding",
      label: `Live ${plural}`,
    });
    return plural;
  }

  function ensureTableExists(tableName, label) {
    const clean = slugSnake(tableName);
    if (state.tables.some((t) => t.id === clean)) return clean;
    state.tables.push({
      id: clean,
      name: clean,
      label: label || clean,
      system: false,
      softDeletes: false,
      columns: [
        { name: "id", type: "id", nullable: false },
        { name: "title", type: "string", nullable: false },
        { name: "description", type: "text", nullable: true },
        { name: "image_url", type: "string", nullable: true },
      ],
    });
    return clean;
  }

  function addWireUnique(wireInput) {
    const exists = state.wires.some(
      (w) =>
        (w.sourceZone === wireInput.sourceZone &&
          w.sourceId === wireInput.sourceId &&
          w.targetZone === wireInput.targetZone &&
          w.targetId === wireInput.targetId) ||
        (w.sourceZone === wireInput.targetZone &&
          w.sourceId === wireInput.targetId &&
          w.targetZone === wireInput.sourceZone &&
          w.targetId === wireInput.sourceId)
    );
    if (exists) return null;
    const wire = { id: `w-${Math.random().toString(36).slice(2, 8)}`, ...wireInput };
    state.wires.push(wire);
    return wire;
  }

  function createDatabaseRelation(fromTable, toTable, type = "hasMany") {
    if (fromTable === toTable) {
      showBanner("Cannot create a self-relation on the same table.", "warn");
      return;
    }
    const existing = state.relations.find(
      (r) =>
        (r.fromTable === fromTable && r.toTable === toTable) ||
        (r.fromTable === toTable && r.toTable === fromTable)
    );
    if (existing) {
      showBanner(`Relation between "${fromTable}" and "${toTable}" already exists.`, "warn");
      return;
    }

    const fk = `${singular(fromTable)}_id`;
    const rel = {
      id: `rel-${Math.random().toString(36).slice(2, 8)}`,
      fromTable,
      toTable,
      type,
      foreignKey: fk,
      onDelete: "cascade",
    };
    state.relations.push(rel);

    const label =
      type === "belongsToMany"
        ? `N:M · pivot`
        : type === "hasOne"
          ? `1:1 · ${fk}`
          : `1:N · ${fk}`;

    const wire = addWireUnique({
      sourceZone: "database",
      sourceId: fromTable,
      targetZone: "database",
      targetId: toTable,
      kind: "relation",
      relationType: type,
      relationId: rel.id,
      label,
    });

    if (wire) {
      state.selection = { kind: "wire", id: wire.id };
    }
    markDirty(true);
    showBanner(
      `Created DB Relation: ${fromTable} (${type}) -> ${toTable} (FK: ${fk}). Click "Confirm & Apply Changes" when ready.`,
      "success"
    );
  }

  function connectEndpoints(srcZone, srcId, tgtZone, tgtId) {
    if (srcZone === tgtZone && srcId === tgtId) return;

    // 1. Database Table <-> Database Table => Direct Foreign Key / Pivot Relation!
    if (srcZone === "database" && tgtZone === "database") {
      createDatabaseRelation(srcId, tgtId, "hasMany");
      renderBoard();
      return;
    }

    // 2. Landing Block <-> Database Table => Live Data Binding!
    if (
      (srcZone === "landing" && tgtZone === "database") ||
      (srcZone === "database" && tgtZone === "landing")
    ) {
      const landingId = srcZone === "landing" ? srcId : tgtId;
      const tableId = srcZone === "database" ? srcId : tgtId;
      const wire = addWireUnique({
        sourceZone: "landing",
        sourceId: landingId,
        targetZone: "database",
        targetId: tableId,
        kind: "data-binding",
        label: `Live ${tableId}`,
      });
      if (wire) {
        state.selection = { kind: "wire", id: wire.id };
        markDirty(true);
        showBanner(`Wired Landing component "${landingId}" -> DB table "${tableId}" (live query).`, "success");
      }
      renderBoard();
      return;
    }

    // 3. Admin Module <-> Database Table => Admin CRUD Management!
    if (
      (srcZone === "admin" && tgtZone === "database") ||
      (srcZone === "database" && tgtZone === "admin")
    ) {
      const adminId = srcZone === "admin" ? srcId : tgtId;
      const tableId = srcZone === "database" ? srcId : tgtId;
      const mod = state.adminModules.find((m) => m.id === adminId);
      if (mod && !mod.tableRef) mod.tableRef = tableId;
      const wire = addWireUnique({
        sourceZone: "database",
        sourceId: tableId,
        targetZone: "admin",
        targetId: adminId,
        kind: "admin-manage",
        label: "Admin CRUD",
      });
      if (wire) {
        state.selection = { kind: "wire", id: wire.id };
        markDirty(true);
        showBanner(`Connected Admin module "${mod?.title || adminId}" <-> table "${tableId}".`, "success");
      }
      renderBoard();
      return;
    }

    // 4. Component <-> Component (Landing<->Admin, Landing<->Landing, Admin<->Admin)
    //    Automatically resolves/creates tables for both components and builds a Database Relation between them!
    const tableA = ensureTableForComponent(srcZone, srcId);
    const tableB = ensureTableForComponent(tgtZone, tgtId);
    if (tableA === tableB) {
      showBanner(`Both components already share table "${tableA}".`, "success");
    } else {
      createDatabaseRelation(tableA, tableB, "hasMany");
    }
    renderBoard();
  }

  function removeWire(wireId) {
    const idx = state.wires.findIndex((w) => w.id === wireId);
    if (idx === -1) return;
    const [removed] = state.wires.splice(idx, 1);
    if (removed.relationId) {
      state.relations = state.relations.filter((r) => r.id !== removed.relationId);
    }
    if (state.selection?.kind === "wire" && state.selection.id === wireId) {
      state.selection = null;
    }
    markDirty(true);
    renderBoard();
  }

  /* Render 3-Column Visual Board */
  function renderBoard() {
    renderLandingColumn();
    renderDatabaseColumn();
    renderAdminColumn();
    renderInspector();
    requestAnimationFrame(drawWires);
  }

  function renderLandingColumn() {
    const container = $("zone-landing-nodes");
    container.innerHTML = "";
    state.landingBlocks.forEach((b, idx) => {
      const isSelected = state.selection?.kind === "landing" && state.selection.id === b.id;
      const card = document.createElement("div");
      card.className = `node-card ${isSelected ? "selected" : ""}`;
      card.dataset.nodeZone = "landing";
      card.dataset.nodeId = b.id;

      let previewHtml = "";
      if (b.type === "hero-full-image" || b.type === "hero-split") {
        const bg = b.imageUrl ? `background-image:url('${escapeHtml(b.imageUrl)}')` : "";
        const ov = (b.overlayOpacity ?? 55) / 100;
        previewHtml = `
          <div class="mini-hero-pv" style="${bg}">
            <div class="ov" style="background:rgba(15,23,42,${b.type === "hero-full-image" ? ov : 0.45})"></div>
            <div class="cnt">
              <h4>${escapeHtml(b.title)}</h4>
              <p>${escapeHtml(b.subtitle).slice(0, 70)}</p>
            </div>
          </div>`;
      } else if (b.type === "picture-cards" || b.type === "gallery") {
        const pics = (b.items || []).slice(0, 3).map((it) => `
          <div class="mini-pic-card">
            ${it.imageUrl ? `<img src="${escapeHtml(it.imageUrl)}" alt="">` : ""}
            <span>${escapeHtml(it.title)}</span>
          </div>`).join("");
        previewHtml = `<div style="font-weight:600;margin-bottom:4px;">${escapeHtml(b.title)}</div><div class="mini-cards-row">${pics}</div>`;
      } else {
        previewHtml = `<div style="font-weight:600;">${escapeHtml(b.title)}</div><div class="muted" style="font-size:11px;margin-top:2px;">${escapeHtml(b.subtitle || b.type)}</div>`;
      }

      card.innerHTML = `
        <div class="node-card-head">
          <span class="node-card-title">${escapeHtml(b.type)}</span>
          <div class="node-mini-actions">
            <button type="button" data-l-act="up" data-idx="${idx}" title="Move up">&uarr;</button>
            <button type="button" data-l-act="down" data-idx="${idx}" title="Move down">&darr;</button>
            <button type="button" data-l-act="del" data-idx="${idx}" title="Remove">&times;</button>
          </div>
        </div>
        <div class="node-card-body">${previewHtml}</div>
        <div class="cable-port port-right" data-port-zone="landing" data-port-id="${escapeHtml(b.id)}" data-port-side="right" title="Drag cable to connect to Database or another Component"></div>
      `;

      card.addEventListener("click", (e) => {
        const actBtn = e.target.closest("button[data-l-act]");
        if (actBtn) {
          e.stopPropagation();
          const i = Number(actBtn.dataset.idx);
          const act = actBtn.dataset.lAct;
          if (act === "up" && i > 0) {
            [state.landingBlocks[i - 1], state.landingBlocks[i]] = [state.landingBlocks[i], state.landingBlocks[i - 1]];
          } else if (act === "down" && i < state.landingBlocks.length - 1) {
            [state.landingBlocks[i + 1], state.landingBlocks[i]] = [state.landingBlocks[i], state.landingBlocks[i + 1]];
          } else if (act === "del") {
            const [rem] = state.landingBlocks.splice(i, 1);
            state.wires = state.wires.filter((w) => !(w.sourceZone === "landing" && w.sourceId === rem.id) && !(w.targetZone === "landing" && w.targetId === rem.id));
            if (state.selection?.id === rem.id) state.selection = null;
          }
          renderBoard();
          return;
        }
        state.selection = { kind: "landing", id: b.id };
        renderBoard();
      });

      container.appendChild(card);
    });
  }

  function renderDatabaseColumn() {
    const container = $("zone-database-nodes");
    container.innerHTML = "";
    state.tables.forEach((tbl) => {
      const isSelected = state.selection?.kind === "database" && state.selection.id === tbl.id;
      const incomingRels = state.relations.filter((r) => r.toTable === tbl.id && r.type !== "belongsToMany");

      const colsHtml = tbl.columns
        .map(
          (c) => `<div class="db-col-row"><span>${escapeHtml(c.name)}</span><span class="db-col-type">${escapeHtml(c.type)}</span></div>`
        )
        .join("");

      const fkHtml = incomingRels
        .map(
          (r) =>
            `<div class="db-col-row fk-col"><span>FK ${escapeHtml(r.foreignKey)}</span><span class="db-col-type">&rarr; ${escapeHtml(r.fromTable)}.id</span></div>`
        )
        .join("");

      const card = document.createElement("div");
      card.className = `node-card ${isSelected ? "selected" : ""}`;
      card.dataset.nodeZone = "database";
      card.dataset.nodeId = tbl.id;
      card.innerHTML = `
        <div class="node-card-head">
          <span class="node-card-title"><code>${escapeHtml(tbl.name)}</code></span>
          <div class="node-mini-actions">
            ${tbl.system ? '<span class="badge" style="font-size:10px;">core</span>' : `<button type="button" data-del-tbl="${escapeHtml(tbl.id)}" title="Delete table">&times;</button>`}
          </div>
        </div>
        <div class="node-card-body">
          <div class="db-col-list">${colsHtml}${fkHtml}</div>
        </div>
        <div class="cable-port port-left port-db" data-port-zone="database" data-port-id="${escapeHtml(tbl.id)}" data-port-side="left" title="Drag cable from/to this table"></div>
        <div class="cable-port port-right port-db" data-port-zone="database" data-port-id="${escapeHtml(tbl.id)}" data-port-side="right" title="Drag cable to another table or Admin module"></div>
      `;

      card.addEventListener("click", (e) => {
        const delBtn = e.target.closest("[data-del-tbl]");
        if (delBtn) {
          e.stopPropagation();
          const tid = delBtn.dataset.delTbl;
          state.tables = state.tables.filter((t) => t.id !== tid);
          state.relations = state.relations.filter((r) => r.fromTable !== tid && r.toTable !== tid);
          state.wires = state.wires.filter((w) => !(w.sourceZone === "database" && w.sourceId === tid) && !(w.targetZone === "database" && w.targetId === tid));
          if (state.selection?.id === tid) state.selection = null;
          renderBoard();
          return;
        }
        state.selection = { kind: "database", id: tbl.id };
        renderBoard();
      });

      container.appendChild(card);
    });
  }

  function renderAdminColumn() {
    const container = $("zone-admin-nodes");
    container.innerHTML = "";
    state.adminModules.forEach((mod, idx) => {
      const isSelected = state.selection?.kind === "admin" && state.selection.id === mod.id;
      const card = document.createElement("div");
      card.className = `node-card ${isSelected ? "selected" : ""}`;
      card.dataset.nodeZone = "admin";
      card.dataset.nodeId = mod.id;
      card.innerHTML = `
        <div class="node-card-head">
          <span class="node-card-title">${escapeHtml(mod.title)}</span>
          <div class="node-mini-actions">
            <button type="button" data-a-del="${idx}" title="Remove module">&times;</button>
          </div>
        </div>
        <div class="node-card-body">
          <div class="muted" style="font-size:11.5px;">${escapeHtml(mod.subtitle)}</div>
          ${mod.tableRef ? `<div style="margin-top:5px;"><span class="badge installed">Table: ${escapeHtml(mod.tableRef)}</span></div>` : ""}
        </div>
        <div class="cable-port port-left port-admin" data-port-zone="admin" data-port-id="${escapeHtml(mod.id)}" data-port-side="left" title="Drag cable to Database table or another Component"></div>
      `;

      card.addEventListener("click", (e) => {
        const delBtn = e.target.closest("[data-a-del]");
        if (delBtn) {
          e.stopPropagation();
          const [rem] = state.adminModules.splice(Number(delBtn.dataset.aDel), 1);
          state.wires = state.wires.filter((w) => !(w.sourceZone === "admin" && w.sourceId === rem.id) && !(w.targetZone === "admin" && w.targetId === rem.id));
          if (state.selection?.id === rem.id) state.selection = null;
          renderBoard();
          return;
        }
        state.selection = { kind: "admin", id: mod.id };
        renderBoard();
      });

      container.appendChild(card);
    });
  }

  /* Compute exact port center relative to unified-board */
  function getPortCenter(zone, id, preferredSide) {
    const board = $("unified-board");
    const boardRect = board.getBoundingClientRect();
    let portEl = board.querySelector(
      `.cable-port[data-port-zone="${zone}"][data-port-id="${id}"][data-port-side="${preferredSide}"]`
    );
    if (!portEl) {
      portEl = board.querySelector(`.cable-port[data-port-zone="${zone}"][data-port-id="${id}"]`);
    }
    if (!portEl) return null;
    const r = portEl.getBoundingClientRect();
    return {
      x: r.left - boardRect.left + r.width / 2,
      y: r.top - boardRect.top + r.height / 2,
    };
  }

  function bezierPath(x1, y1, x2, y2, loopSameColumn = false) {
    if (loopSameColumn) {
      // Smooth outward arc for Table <-> Table relations in center column
      const arcOffset = Math.max(58, Math.abs(y2 - y1) * 0.32);
      const midX = Math.max(x1, x2) + arcOffset;
      return {
        d: `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`,
        midX: x1 + arcOffset * 0.72,
        midY: (y1 + y2) / 2,
      };
    }
    const dx = Math.max(48, Math.abs(x2 - x1) * 0.45);
    const c1x = x1 < x2 ? x1 + dx : x1 - dx;
    const c2x = x1 < x2 ? x2 - dx : x2 + dx;
    return {
      d: `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`,
      midX: (x1 + x2) / 2,
      midY: (y1 + y2) / 2,
    };
  }

  function drawWires() {
    const svg = $("wire-svg");
    const labelsLayer = $("wire-labels-layer");
    const board = $("unified-board");
    if (!svg || !board) return;

    svg.setAttribute("width", String(board.scrollWidth));
    svg.setAttribute("height", String(board.scrollHeight));
    svg.innerHTML = "";
    labelsLayer.innerHTML = "";

    for (const w of state.wires) {
      let srcSide = "right";
      let tgtSide = "left";
      let sameCol = false;

      if (w.sourceZone === "database" && w.targetZone === "database") {
        srcSide = "right";
        tgtSide = "right";
        sameCol = true;
      } else if (w.sourceZone === "landing" && w.targetZone === "database") {
        srcSide = "right";
        tgtSide = "left";
      } else if (w.sourceZone === "database" && w.targetZone === "admin") {
        srcSide = "right";
        tgtSide = "left";
      } else if (w.sourceZone === "admin" && w.targetZone === "database") {
        srcSide = "left";
        tgtSide = "right";
      }

      const p1 = getPortCenter(w.sourceZone, w.sourceId, srcSide);
      const p2 = getPortCenter(w.targetZone, w.targetId, tgtSide);
      if (!p1 || !p2) continue;

      const { d, midX, midY } = bezierPath(p1.x, p1.y, p2.x, p2.y, sameCol);
      const isSelected = state.selection?.kind === "wire" && state.selection.id === w.id;

      const pathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
      pathEl.setAttribute("d", d);
      pathEl.setAttribute("class", `wire-path ${w.kind} ${isSelected ? "selected" : ""}`);
      svg.appendChild(pathEl);

      // Clickable cable pill badge
      const badge = document.createElement("button");
      badge.type = "button";
      badge.className = `wire-badge ${w.kind} ${isSelected ? "selected" : ""}`;
      badge.style.left = `${midX}px`;
      badge.style.top = `${midY}px`;
      badge.textContent = w.label || w.kind;
      badge.addEventListener("click", (e) => {
        e.stopPropagation();
        state.selection = { kind: "wire", id: w.id };
        renderBoard();
      });
      labelsLayer.appendChild(badge);
    }

    // Live rubber-band cable while user drags
    if (state.dragWire) {
      const { startX, startY, curX, curY } = state.dragWire;
      const { d } = bezierPath(startX, startY, curX, curY, false);
      const draftPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      draftPath.setAttribute("d", d);
      draftPath.setAttribute("class", "wire-path draft");
      svg.appendChild(draftPath);
    }
  }

  /* Context Inspector Below Board */
  function renderInspector() {
    const heading = $("inspector-heading");
    const sub = $("inspector-subtitle");
    const body = $("inspector-content");
    const sel = state.selection;

    if (!sel) {
      heading.textContent = "Inspector";
      sub.textContent = "Click any Landing block, Database table, Admin module, or Cable badge to customize it.";
      body.innerHTML = "";
      return;
    }

    if (sel.kind === "wire") {
      const wire = state.wires.find((w) => w.id === sel.id);
      if (!wire) { state.selection = null; renderInspector(); return; }
      const rel = wire.relationId ? state.relations.find((r) => r.id === wire.relationId) : null;

      heading.textContent = `Cable Inspector · ${wire.kind}`;
      sub.textContent = `${wire.sourceZone}:${wire.sourceId}  ->  ${wire.targetZone}:${wire.targetId}`;

      if (rel) {
        body.innerHTML = `
          <label class="field">
            <span>Relationship Type</span>
            <select id="ins-rel-type">
              <option value="hasMany" ${rel.type === "hasMany" ? "selected" : ""}>1 : N (hasMany / belongsTo)</option>
              <option value="hasOne" ${rel.type === "hasOne" ? "selected" : ""}>1 : 1 (hasOne / belongsTo)</option>
              <option value="belongsToMany" ${rel.type === "belongsToMany" ? "selected" : ""}>N : M (belongsToMany + Pivot Table)</option>
            </select>
          </label>
          <label class="field">
            <span>Foreign Key Column</span>
            <input type="text" id="ins-rel-fk" value="${escapeHtml(rel.foreignKey || "")}" ${rel.type === "belongsToMany" ? "disabled" : ""} />
          </label>
          <label class="field">
            <span>On Delete Behavior</span>
            <select id="ins-rel-del">
              <option value="cascade" ${rel.onDelete === "cascade" ? "selected" : ""}>cascade</option>
              <option value="set null" ${rel.onDelete === "set null" ? "selected" : ""}>set null</option>
              <option value="restrict" ${rel.onDelete === "restrict" ? "selected" : ""}>restrict</option>
            </select>
          </label>
          <div class="field" style="justify-content:flex-end;">
            <button type="button" class="btn btn-danger" id="btn-ins-del-wire">Disconnect Cable &amp; Remove Relation</button>
          </div>
        `;
        $("ins-rel-type").addEventListener("change", (e) => {
          rel.type = e.target.value;
          wire.relationType = rel.type;
          wire.label =
            rel.type === "belongsToMany"
              ? "N:M · pivot"
              : rel.type === "hasOne"
                ? `1:1 · ${rel.foreignKey}`
                : `1:N · ${rel.foreignKey}`;
          renderBoard();
        });
        $("ins-rel-fk").addEventListener("input", (e) => {
          rel.foreignKey = slugSnake(e.target.value);
          wire.label = `${rel.type === "hasOne" ? "1:1" : "1:N"} · ${rel.foreignKey}`;
          renderBoard();
        });
        $("ins-rel-del").addEventListener("change", (e) => {
          rel.onDelete = e.target.value;
        });
      } else {
        body.innerHTML = `
          <div class="field">
            <span>Binding Description</span>
            <p class="muted" style="margin:0;">${
              wire.kind === "data-binding"
                ? `Landing block "${wire.sourceId}" automatically queries live records from table "${wire.targetId}".`
                : `Admin module "${wire.targetId}" manages table "${wire.sourceId}" in /admin.`
            }</p>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="button" class="btn btn-danger" id="btn-ins-del-wire">Disconnect Cable</button>
          </div>
        `;
      }
      $("btn-ins-del-wire").addEventListener("click", () => removeWire(wire.id));
      return;
    }

    if (sel.kind === "landing") {
      const b = state.landingBlocks.find((x) => x.id === sel.id);
      if (!b) return;
      heading.textContent = `Landing Component · ${b.type}`;
      sub.textContent = `ID: ${b.id} — Drag its right ● port to a Database table or another component.`;

      const supportsImg = ["hero-full-image", "hero-split"].includes(b.type);
      const supportsItems = ["picture-cards", "feature-cards", "stats-strip", "gallery"].includes(b.type);

      body.innerHTML = `
        <label class="field"><span>Title</span><input type="text" id="ins-l-title" value="${escapeHtml(b.title)}" /></label>
        <label class="field"><span>Subtitle</span><input type="text" id="ins-l-sub" value="${escapeHtml(b.subtitle)}" /></label>
        <label class="field">
          <span>Alignment &amp; Columns</span>
          <div class="field-row">
            <select id="ins-l-align"><option value="center" ${b.align === "center" ? "selected" : ""}>Center</option><option value="left" ${b.align === "left" ? "selected" : ""}>Left</option></select>
            <select id="ins-l-cols">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${b.columns === n ? "selected" : ""}>${n} Col</option>`).join("")}</select>
          </div>
        </label>
        ${
          supportsImg
            ? `<div class="field">
                <span>Hero Photo URL &amp; Overlay (${b.overlayOpacity ?? 55}%)</span>
                <input type="text" id="ins-l-img" value="${escapeHtml(b.imageUrl || "")}" />
                <input type="range" id="ins-l-ov" min="0" max="90" value="${b.overlayOpacity ?? 55}" />
                <div class="preset-photos">${PHOTO_PRESETS.map((p) => `<button type="button" class="preset-photo-btn" data-p-url="${escapeHtml(p.url)}" title="${escapeHtml(p.label)}"><img src="${escapeHtml(p.url)}" alt=""></button>`).join("")}</div>
              </div>`
            : ""
        }
        ${
          supportsItems
            ? `<div class="field" style="grid-column: 1 / -1;">
                <div class="field-label-row"><span>Cards (${(b.items || []).length})</span><button type="button" class="btn btn-sm btn-outline" id="btn-ins-add-card">+ Add Card</button></div>
                <div id="ins-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;"></div>
              </div>`
            : ""
        }
      `;

      $("ins-l-title").addEventListener("input", (e) => { b.title = e.target.value; renderLandingColumn(); requestAnimationFrame(drawWires); });
      $("ins-l-sub").addEventListener("input", (e) => { b.subtitle = e.target.value; renderLandingColumn(); requestAnimationFrame(drawWires); });
      $("ins-l-align").addEventListener("change", (e) => { b.align = e.target.value; });
      $("ins-l-cols").addEventListener("change", (e) => { b.columns = Number(e.target.value); });

      if ($("ins-l-img")) {
        $("ins-l-img").addEventListener("input", (e) => { b.imageUrl = e.target.value; renderLandingColumn(); requestAnimationFrame(drawWires); });
        $("ins-l-ov").addEventListener("input", (e) => { b.overlayOpacity = Number(e.target.value); renderLandingColumn(); requestAnimationFrame(drawWires); });
        body.querySelectorAll("[data-p-url]").forEach((btn) => {
          btn.addEventListener("click", () => {
            b.imageUrl = btn.dataset.pUrl;
            $("ins-l-img").value = b.imageUrl;
            renderLandingColumn();
            requestAnimationFrame(drawWires);
          });
        });
      }

      if (supportsItems) {
        const grid = $("ins-cards-grid");
        (b.items || []).forEach((item, idx) => {
          const box = document.createElement("div");
          box.className = "inspector-card-item";
          box.innerHTML = `
            <div class="field-label-row"><strong style="font-size:11px;">Card #${idx + 1}</strong><button type="button" class="btn btn-sm btn-ghost" data-del-c="${idx}">&times;</button></div>
            <input type="text" value="${escapeHtml(item.title)}" placeholder="Title" data-ci="${idx}" data-ck="title" />
            <input type="text" value="${escapeHtml(item.description)}" placeholder="Description" data-ci="${idx}" data-ck="description" />
            ${b.type === "picture-cards" || b.type === "gallery" ? `<input type="text" value="${escapeHtml(item.imageUrl || "")}" placeholder="Image URL" data-ci="${idx}" data-ck="imageUrl" />` : ""}
          `;
          grid.appendChild(box);
        });
        grid.querySelectorAll("input").forEach((inp) => {
          inp.addEventListener("input", () => {
            b.items[Number(inp.dataset.ci)][inp.dataset.ck] = inp.value;
            renderLandingColumn();
            requestAnimationFrame(drawWires);
          });
        });
        grid.querySelectorAll("[data-del-c]").forEach((btn) => {
          btn.addEventListener("click", () => {
            b.items.splice(Number(btn.dataset.delC), 1);
            renderBoard();
          });
        });
        $("btn-ins-add-card").addEventListener("click", () => {
          b.items.push({
            title: `Card ${b.items.length + 1}`,
            description: "Editable card description.",
            imageUrl: PHOTO_PRESETS[b.items.length % PHOTO_PRESETS.length].url,
            tag: "New",
            value: "100+",
            linkText: "",
            linkUrl: "#",
          });
          renderBoard();
        });
      }
      return;
    }

    if (sel.kind === "database") {
      const tbl = state.tables.find((t) => t.id === sel.id);
      if (!tbl) return;
      heading.textContent = `Database Table · ${tbl.name}`;
      sub.textContent = "Drag from this table's ● port to another table to create a Foreign Key relation (1:N / 1:1 / N:M).";

      body.innerHTML = `
        <div class="field" style="grid-column: 1 / -1;">
          <div class="field-label-row">
            <span>Columns (${tbl.columns.length})</span>
            ${tbl.system ? '<span class="muted" style="font-size:11.5px;">Core table (relations allowed)</span>' : '<button type="button" class="btn btn-sm btn-outline" id="btn-ins-add-col">+ Add Column</button>'}
          </div>
          <div id="ins-cols-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;"></div>
        </div>
      `;

      const colsGrid = $("ins-cols-grid");
      tbl.columns.forEach((col, idx) => {
        const box = document.createElement("div");
        box.className = "inspector-card-item";
        box.innerHTML = `
          <div class="field-row">
            <input type="text" value="${escapeHtml(col.name)}" ${tbl.system || col.name === "id" ? "disabled" : ""} data-coli="${idx}" data-colk="name" />
            <select ${tbl.system || col.name === "id" ? "disabled" : ""} data-coli="${idx}" data-colk="type">
              ${["id", "string", "text", "integer", "decimal", "boolean", "date", "timestamp", "json"].map((t) => `<option value="${t}" ${col.type === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            ${!tbl.system && col.name !== "id" ? `<button type="button" class="btn btn-sm btn-ghost" data-del-col="${idx}">&times;</button>` : ""}
          </div>
        `;
        colsGrid.appendChild(box);
      });

      colsGrid.querySelectorAll("input, select").forEach((el) => {
        el.addEventListener("change", () => {
          const i = Number(el.dataset.coli);
          const k = el.dataset.colk;
          tbl.columns[i][k] = k === "name" ? slugSnake(el.value) : el.value;
          renderDatabaseColumn();
          requestAnimationFrame(drawWires);
        });
      });
      colsGrid.querySelectorAll("[data-del-col]").forEach((btn) => {
        btn.addEventListener("click", () => {
          tbl.columns.splice(Number(btn.dataset.delCol), 1);
          renderBoard();
        });
      });
      if ($("btn-ins-add-col")) {
        $("btn-ins-add-col").addEventListener("click", () => {
          tbl.columns.push({ name: `column_${tbl.columns.length}`, type: "string", nullable: true });
          renderBoard();
        });
      }
      return;
    }

    if (sel.kind === "admin") {
      const mod = state.adminModules.find((m) => m.id === sel.id);
      if (!mod) return;
      heading.textContent = `Admin Module · ${mod.title}`;
      sub.textContent = "Drag its left ● port to any Database table or Landing component to connect.";
      body.innerHTML = `
        <label class="field"><span>Module Title</span><input type="text" id="ins-a-title" value="${escapeHtml(mod.title)}" /></label>
        <label class="field"><span>Description</span><input type="text" id="ins-a-sub" value="${escapeHtml(mod.subtitle)}" /></label>
      `;
      $("ins-a-title").addEventListener("input", (e) => { mod.title = e.target.value; renderAdminColumn(); requestAnimationFrame(drawWires); });
      $("ins-a-sub").addEventListener("input", (e) => { mod.subtitle = e.target.value; renderAdminColumn(); requestAnimationFrame(drawWires); });
    }
  }

  /* Pointer Drag-and-Drop Cable Wiring */
  const board = $("unified-board");
  board.addEventListener("pointerdown", (e) => {
    const port = e.target.closest(".cable-port");
    if (!port) return;
    e.preventDefault();
    e.stopPropagation();

    const boardRect = board.getBoundingClientRect();
    const r = port.getBoundingClientRect();
    state.dragWire = {
      sourceZone: port.dataset.portZone,
      sourceId: port.dataset.portId,
      sourceSide: port.dataset.portSide,
      startX: r.left - boardRect.left + r.width / 2,
      startY: r.top - boardRect.top + r.height / 2,
      curX: e.clientX - boardRect.left,
      curY: e.clientY - boardRect.top,
    };
    board.classList.add("board-dragging");
    drawWires();
  });

  window.addEventListener("pointermove", (e) => {
    if (!state.dragWire) return;
    const boardRect = board.getBoundingClientRect();
    state.dragWire.curX = e.clientX - boardRect.left;
    state.dragWire.curY = e.clientY - boardRect.top;

    board.querySelectorAll(".node-card.drop-hover").forEach((el) => el.classList.remove("drop-hover"));
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const targetCard = under?.closest?.(".node-card");
    if (targetCard) targetCard.classList.add("drop-hover");

    drawWires();
  });

  window.addEventListener("pointerup", (e) => {
    if (!state.dragWire) return;
    const drag = state.dragWire;
    state.dragWire = null;
    board.classList.remove("board-dragging");
    board.querySelectorAll(".node-card.drop-hover").forEach((el) => el.classList.remove("drop-hover"));

    const under = document.elementFromPoint(e.clientX, e.clientY);
    const targetPort = under?.closest?.(".cable-port");
    const targetCard = under?.closest?.(".node-card");

    if (targetPort) {
      connectEndpoints(drag.sourceZone, drag.sourceId, targetPort.dataset.portZone, targetPort.dataset.portId);
    } else if (targetCard) {
      connectEndpoints(drag.sourceZone, drag.sourceId, targetCard.dataset.nodeZone, targetCard.dataset.nodeId);
    } else {
      drawWires();
    }
  });

  window.addEventListener("resize", () => {
    if (state.step === 2) requestAnimationFrame(drawWires);
  });

  /* Build Final Blueprint Payload */
  function collectBlueprint() {
    const projectName = $("st-project-name").value.trim() || "my-laravel-portal";
    const siteTitle = $("st-site-title").value.trim() || projectName;
    const parentDir = $("st-parent-dir").value.trim();
    const entryRadio = document.querySelector('input[name="st-entry"]:checked');
    const entryPoint = entryRadio ? entryRadio.value : "landing";

    const hasAdminLanding = state.adminModules.some((m) => m.type === "landing-cms");
    const hasAdminUsers = state.adminModules.some((m) => m.type === "user-manager");
    const hasAdminArticles = state.adminModules.some((m) => m.type === "article-manager") || state.tables.some((t) => t.id === "articles");

    return {
      projectName,
      parentDir,
      siteTitle,
      laravelVersion: "12",
      theme: $("st-theme").value,
      noInstall: $("st-install-mode").value === "scaffold",
      entryPoint,
      database: {
        driver: $("st-db-driver").value,
        host: $("st-db-host").value.trim() || "127.0.0.1",
        port: $("st-db-port").value.trim() || "3306",
        database: $("st-db-name").value.trim() || slugSnake(projectName),
        username: $("st-db-user").value.trim() || "root",
        password: $("st-db-pass").value,
        createDatabaseIfMissing: $("st-db-create").checked,
        runMigrations: $("st-db-migrate").checked,
      },
      auth: {
        enabled: $("st-auth-enabled").checked,
        allowRegistration: $("st-auth-register").checked,
        seedAdmin: true,
        adminName: $("st-admin-name").value.trim() || "Administrator",
        adminEmail: $("st-admin-email").value.trim() || "admin@example.com",
        adminPassword: $("st-admin-pass").value || "password",
      },
      landing: {
        enabled: state.landingBlocks.length > 0 || entryPoint === "landing",
        blocks: state.landingBlocks,
      },
      admin: {
        enabled: state.adminModules.length > 0,
        manageUsers: hasAdminUsers,
        manageLandingContent: hasAdminLanding,
        manageArticles: hasAdminArticles,
        widgets: ["kpi-stats", "quick-actions", "recent-users"],
      },
      cruds: [],
      tables: state.tables,
      relations: state.relations,
      wires: state.wires.map(({ id, sourceZone, sourceId, targetZone, targetId, kind, relationType, label }) => ({
        id,
        sourceZone,
        sourceId,
        targetZone,
        targetId,
        kind,
        relationType,
        label,
      })),
    };
  }

  function renderSummary() {
    const bp = collectBlueprint();
    const relText =
      bp.relations.length > 0
        ? bp.relations
            .map((r) => `${r.fromTable} (${r.type}) -> ${r.toTable}${r.type === "belongsToMany" ? " [pivot]" : ` [${r.foreignKey}]`}`)
            .join(" · ")
        : "None";

    $("st-summary").innerHTML = `
      <div class="stack-item"><span>Project</span><strong>${escapeHtml(bp.projectName)} (${escapeHtml(bp.siteTitle)})</strong></div>
      <div class="stack-item"><span>Destination</span><code>${escapeHtml(bp.parentDir || "(Select folder in Step 1)")}</code></div>
      <div class="stack-item"><span>Entry Route (<code>/</code>)</span><strong>${bp.entryPoint === "landing" ? "Landing Page (/)" : "Login Page (/login)"}</strong></div>
      <div class="stack-item"><span>Database</span><strong>${escapeHtml(bp.database.driver)} · ${escapeHtml(bp.database.database)}</strong></div>
      <div class="stack-item"><span>Admin Account</span><code>${escapeHtml(bp.auth.adminEmail)} / ${escapeHtml(bp.auth.adminPassword)}</code></div>
      <div class="stack-item"><span>Landing Blocks</span><strong>${bp.landing.blocks.length} section(s)</strong></div>
      <div class="stack-item"><span>Database Tables</span><strong>${bp.tables.map((t) => t.name).join(", ")}</strong></div>
      <div class="stack-item"><span>Wired DB Relations</span><strong>${escapeHtml(relText)}</strong></div>
      <div class="stack-item"><span>Total Cables</span><strong>${bp.wires.length} active wire(s)</strong></div>
    `;
  }

  async function openConfirmDialog() {
    const bp = collectBlueprint();
    if (!bp.parentDir) {
      showBanner("Select a destination parent folder in Step 1 first.", "warn");
      setStep(1);
      return;
    }

    let check;
    try {
      check = unwrap(await api.checkBlueprintTarget(bp.parentDir, bp.projectName));
    } catch (err) {
      showBanner(err.message, "error");
      return;
    }

    if (check.exists && !check.isEmpty && !check.isLaravelProject) {
      showBanner(
        `Folder "${check.targetPath}" already exists and is not a Laravel project. Choose a different project name.`,
        "error"
      );
      return;
    }

    const isUpdateMode = Boolean(check.exists && !check.isEmpty && check.isLaravelProject);
    const finalBp = { ...bp, updateExisting: isUpdateMode };
    state.pendingConfirm = { blueprint: finalBp, isUpdateMode, targetPath: check.targetPath };

    const titleEl = $("dialog-confirm-bp-title");
    const bodyEl = $("confirm-bp-body");
    const proceedBtn = $("btn-confirm-bp-proceed");

    const relSummary =
      bp.relations.length > 0
        ? bp.relations
            .map((r) => `<li><code>${escapeHtml(r.fromTable)}</code> (${escapeHtml(r.type)}) &rarr; <code>${escapeHtml(r.toTable)}</code></li>`)
            .join("")
        : "<li>No custom foreign key relations</li>";

    if (isUpdateMode) {
      titleEl.textContent = `Confirm Update — ${bp.projectName}`;
      proceedBtn.textContent = "Confirm & Apply Update";
      bodyEl.innerHTML = `
        <div class="callout" style="margin-bottom:4px;border-color:var(--primary);">
          <div>
            <strong>Update Existing Laravel Project (Safe Incremental Sync)</strong>
            <p class="muted">Target: <code>${escapeHtml(check.targetPath)}</code><br/>Preserves <code>APP_KEY</code> &amp; existing data, skips duplicate migrations, adds new tables/relations, updates Landing CMS &amp; Admin sidebar.</p>
          </div>
        </div>
        <div><strong>Landing Sections (${bp.landing.blocks.length}):</strong> ${escapeHtml(bp.landing.blocks.map((b) => b.type).join(", "))}</div>
        <div><strong>Database Tables (${bp.tables.length}):</strong> <code>${escapeHtml(bp.tables.map((t) => t.name).join(", "))}</code></div>
        <div><strong>Wired Relations (${bp.relations.length}):</strong><ul class="plan-list">${relSummary}</ul></div>
        <div><strong>Database Sync:</strong> ${bp.database.runMigrations ? "Will run <code>php artisan migrate --force --seed</code> automatically." : "Migrations generated only (run manually)."}</div>
      `;
    } else {
      titleEl.textContent = `Confirm Create New Project — ${bp.projectName}`;
      proceedBtn.textContent = "Confirm & Create Project";
      bodyEl.innerHTML = `
        <div><strong>Destination:</strong> <code>${escapeHtml(check.targetPath)}</code></div>
        <div><strong>Entry Page (<code>/</code>):</strong> ${bp.entryPoint === "landing" ? "Landing Page (/)" : "Login Page (/login)"}</div>
        <div><strong>Database:</strong> ${escapeHtml(bp.database.driver)} · <code>${escapeHtml(bp.database.database)}</code></div>
        <div><strong>Admin Account:</strong> <code>${escapeHtml(bp.auth.adminEmail)}</code></div>
        <div><strong>Landing Sections (${bp.landing.blocks.length}) &amp; Tables (${bp.tables.length}):</strong> <code>${escapeHtml(bp.tables.map((t) => t.name).join(", "))}</code></div>
        <div><strong>Wired Relations (${bp.relations.length}):</strong><ul class="plan-list">${relSummary}</ul></div>
      `;
    }

    $("dialog-confirm-blueprint").showModal();
  }

  async function executeConfirmedBlueprint() {
    if (!state.pendingConfirm) return;
    const { blueprint: bp, isUpdateMode } = state.pendingConfirm;
    $("dialog-confirm-blueprint").close("confirmed");
    setStep(3);

    const btn = $("btn-st-build");
    const logEl = $("st-build-log");
    btn.disabled = true;
    btn.textContent = isUpdateMode ? "Applying Update..." : "Building Project...";
    $("st-launch-card").classList.add("hidden");
    logEl.textContent = `[start] ${isUpdateMode ? "Updating existing" : "Building new"} project "${bp.projectName}" (${bp.landing.blocks.length} sections, ${bp.tables.length} tables, ${bp.relations.length} relations)...\n`;

    const unsub = api.onBlueprintProgress((stepMsg) => {
      logEl.textContent += `[step] ${stepMsg}\n`;
      logEl.scrollTop = logEl.scrollHeight;
    });

    try {
      const res = unwrap(await api.buildBlueprint(bp));
      state.lastBuildResult = res;
      markDirty(false);
      logEl.textContent += `\n[done] ${res.mode === "updated" ? "Updated" : "Created"} ${res.generatedFiles.length} file(s) at ${res.projectPath}\n`;
      if (res.skippedExistingMigrations?.length) {
        logEl.textContent += `[info] Preserved existing migrations: ${res.skippedExistingMigrations.join(", ")}\n`;
      }
      if (res.migrationsRan) {
        logEl.textContent += `[db] Migrations & Seeders succeeded!\n`;
      } else if (res.migrationWarning) {
        logEl.textContent += `[warn] Auto-migrate warning: ${res.migrationWarning}\n`;
      }
      if (res.adminCredentials) {
        logEl.textContent += `[admin] Login: ${res.adminCredentials.email} / ${res.adminCredentials.password}\n`;
      }

      $("st-launch-info").textContent = res.adminCredentials
        ? `${res.mode === "updated" ? "Updated" : "Ready"} at ${res.projectPath} — Admin: ${res.adminCredentials.email} / ${res.adminCredentials.password}`
        : `Ready at ${res.projectPath}`;
      $("st-launch-card").classList.remove("hidden");
      showBanner(
        res.mode === "updated"
          ? `Project "${res.projectName}" updated successfully! Refresh your browser.`
          : `Project "${res.projectName}" built with all wired relations!`,
        "success"
      );
      logActivity(`${res.mode === "updated" ? "Updated" : "Built"} "${res.projectName}" (${res.generatedFiles.length} files, ${bp.relations.length} DB relations).`);
      await onProjectBuilt(res.projectPath);
    } catch (err) {
      logEl.textContent += `\n[error] ${err.message}\n`;
      showBanner(err.message, "error");
    } finally {
      unsub();
      btn.disabled = false;
      btn.textContent = "Confirm & Build / Update Project";
      state.pendingConfirm = null;
    }
  }

  async function loadFromProject(projectPath) {
    try {
      const saved = unwrap(await api.loadBlueprint(projectPath));
      if (!saved) return false;

      $("st-project-name").value = saved.projectName;
      $("st-site-title").value = saved.siteTitle || saved.projectName;
      $("st-parent-dir").value = saved.parentDir;
      $("st-theme").value = saved.theme || "blue";
      $("st-install-mode").value = saved.noInstall ? "scaffold" : "composer";

      const entryRadio = document.querySelector(`input[name="st-entry"][value="${saved.entryPoint || "landing"}"]`);
      if (entryRadio) {
        entryRadio.checked = true;
        document.querySelectorAll("#st-entry-group .choice-card").forEach((c) => {
          c.classList.toggle("selected", c.querySelector("input").checked);
        });
      }

      $("st-db-driver").value = saved.database.driver;
      $("st-db-conn-row").classList.toggle("hidden", saved.database.driver === "sqlite");
      $("st-db-host").value = saved.database.host;
      $("st-db-port").value = saved.database.port;
      $("st-db-name").value = saved.database.database;
      $("st-db-user").value = saved.database.username;
      $("st-db-pass").value = saved.database.password;
      $("st-db-create").checked = Boolean(saved.database.createDatabaseIfMissing);
      $("st-db-migrate").checked = Boolean(saved.database.runMigrations);

      $("st-auth-enabled").checked = Boolean(saved.auth.enabled);
      $("st-auth-register").checked = Boolean(saved.auth.allowRegistration);
      $("st-admin-name").value = saved.auth.adminName;
      $("st-admin-email").value = saved.auth.adminEmail;
      $("st-admin-pass").value = saved.auth.adminPassword;

      if (saved.landing?.blocks?.length) state.landingBlocks = saved.landing.blocks;
      if (saved.tables?.length) state.tables = saved.tables;
      if (saved.relations) state.relations = saved.relations;
      if (saved.wires) {
        state.wires = saved.wires.map((w) => {
          const matchingRel =
            w.kind === "relation"
              ? state.relations.find(
                  (r) =>
                    (r.fromTable === w.sourceId && r.toTable === w.targetId) ||
                    (r.fromTable === w.targetId && r.toTable === w.sourceId)
                )
              : null;
          return { ...w, ...(matchingRel ? { relationId: matchingRel.id } : {}) };
        });
      }

      markDirty(false);
      if (state.step === 2) renderBoard();
      if (state.step === 3) renderSummary();
      return true;
    } catch {
      return false;
    }
  }

  /* Wire Up All Studio Controls */
  seedDefaultWorkspace();

  $("st-project-name").addEventListener("input", (e) => {
    const val = e.target.value.trim();
    if (val) {
      $("st-db-name").value = slugSnake(val);
      $("st-site-title").value = val.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    }
  });

  $("st-db-driver").addEventListener("change", (e) => {
    const driver = e.target.value;
    $("st-db-conn-row").classList.toggle("hidden", driver === "sqlite");
    if (driver === "pgsql") $("st-db-port").value = "5432";
    if (driver === "mysql") $("st-db-port").value = "3306";
  });

  document.querySelectorAll('input[name="st-entry"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      document.querySelectorAll("#st-entry-group .choice-card").forEach((c) => {
        c.classList.toggle("selected", c.querySelector("input").checked);
      });
    });
  });

  $("btn-st-pick-parent").addEventListener("click", async () => {
    const folder = unwrap(await api.pickFolder("Select Destination Parent Folder"));
    if (folder) $("st-parent-dir").value = folder;
  });

  document.querySelectorAll("#studio-stepper .step-pill").forEach((pill) => {
    pill.addEventListener("click", () => setStep(pill.dataset.step));
  });
  document.querySelectorAll("[data-goto-step]").forEach((btn) => {
    btn.addEventListener("click", () => setStep(btn.dataset.gotoStep));
  });

  $("btn-add-landing-node").addEventListener("click", () => {
    const block = createLandingBlock($("add-landing-select").value);
    state.landingBlocks.push(block);
    state.selection = { kind: "landing", id: block.id };
    markDirty(true);
    renderBoard();
  });

  $("btn-add-table-node").addEventListener("click", () => {
    const raw = $("new-table-name").value.trim() || `items_${state.tables.length}`;
    const clean = slugSnake(raw);
    ensureTableExists(clean, raw);
    $("new-table-name").value = "";
    state.selection = { kind: "database", id: clean };
    markDirty(true);
    renderBoard();
  });

  $("btn-add-admin-node").addEventListener("click", () => {
    const type = $("add-admin-select").value;
    const id = `admin-${type}-${Math.random().toString(36).slice(2, 5)}`;
    const presets = {
      "crud-manager": { title: "Custom CRUD Manager", subtitle: "Wire to any DB table for full CRUD", tableRef: null },
      "landing-cms": { title: "Landing Page CMS", subtitle: "Edit hero photos & cards", tableRef: "landing_sections" },
      "user-manager": { title: "User Management", subtitle: "Manage app users", tableRef: "users" },
      "article-manager": { title: "Articles Manager", subtitle: "Publish news articles", tableRef: "articles" },
      "kpi-stats": { title: "KPI Stat Cards", subtitle: "Dashboard metric cards", tableRef: null },
    };
    const p = presets[type] || presets["crud-manager"];
    state.adminModules.push({ id, type, ...p });
    if (type === "article-manager") ensureTableExists("articles", "Articles");
    state.selection = { kind: "admin", id };
    markDirty(true);
    renderBoard();
  });

  $("btn-st-reset-canvas").addEventListener("click", () => {
    seedDefaultWorkspace();
    markDirty(true);
    renderBoard();
  });

  $("btn-st-clear-wires").addEventListener("click", () => {
    state.wires = [];
    state.relations = [];
    if (state.selection?.kind === "wire") state.selection = null;
    markDirty(true);
    renderBoard();
  });

  $("btn-st-confirm-apply").addEventListener("click", openConfirmDialog);
  $("btn-st-build").addEventListener("click", openConfirmDialog);
  $("btn-confirm-bp-proceed").addEventListener("click", executeConfirmedBlueprint);
  $("btn-st-open-folder").addEventListener("click", async () => {
    if (state.lastBuildResult?.projectPath) await api.openFolder(state.lastBuildResult.projectPath);
  });
  $("btn-st-launch-server").addEventListener("click", async () => {
    if (!state.lastBuildResult?.projectPath) return;
    try {
      const s = unwrap(await api.startServer(state.lastBuildResult.projectPath, 8000));
      showBanner(`Laravel server running at ${s.url}`, "success");
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  return { setStep, loadFromProject };
}
