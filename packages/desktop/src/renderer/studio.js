const PHOTO_PRESETS = [
  {
    label: "Modern Office",
    url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80",
  },
  {
    label: "Architecture",
    url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80",
  },
  {
    label: "Analytics",
    url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Workspace",
    url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Engineering",
    url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Nature Peak",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80",
  },
];

function createBlockTemplate(type) {
  const uid = `${type}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "hero-full-image":
      return {
        id: uid,
        type,
        visible: true,
        title: "Build Something Remarkable",
        subtitle: "Full-image hero section with customizable darkness overlay, alignment, and action buttons.",
        imageUrl: PHOTO_PRESETS[0].url,
        overlayOpacity: 55,
        align: "center",
        columns: 3,
        ctaText: "Explore Now",
        ctaHref: "#cards",
        secondaryCtaText: "Admin Login",
        secondaryCtaHref: "/login",
        items: [],
      };
    case "hero-split":
      return {
        id: uid,
        type,
        visible: true,
        title: "Modern Digital Platform",
        subtitle: "Two-column hero pairing clear messaging with a crisp visual showcase.",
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
        title: "Simple. Fast. Reliable.",
        subtitle: "Clean minimalist headline section without visual distractions.",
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
        title: "Picture Cards Showcase",
        subtitle: "Highlight products, services, or visual stories with image cards.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "left",
        columns: 3,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [
          { title: "Card One", description: "Clean picture card managed directly from Admin.", imageUrl: PHOTO_PRESETS[2].url, tag: "Featured", value: "", linkText: "", linkUrl: "#" },
          { title: "Card Two", description: "Update titles, photos, and tags anytime.", imageUrl: PHOTO_PRESETS[3].url, tag: "Popular", value: "", linkText: "", linkUrl: "#" },
          { title: "Card Three", description: "Responsive across desktop and mobile screens.", imageUrl: PHOTO_PRESETS[4].url, tag: "New", value: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "feature-cards":
      return {
        id: uid,
        type,
        visible: true,
        title: "Core Features",
        subtitle: "Everything your team needs out of the box.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "left",
        columns: 3,
        ctaText: "",
        ctaHref: "#",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [
          { title: "Authentication Ready", description: "Login, register, and admin protection preconfigured.", imageUrl: "", tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Dynamic Admin CMS", description: "Manage landing page text & images without editing code.", imageUrl: "", tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Instant CRUD", description: "Models, migrations, controllers, and Blade views generated cleanly.", imageUrl: "", tag: "", value: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "stats-strip":
      return {
        id: uid,
        type,
        visible: true,
        title: "Impact by the Numbers",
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
          { title: "Active Users", value: "12,400+", description: "Active Users", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
          { title: "Projects Built", value: "480+", description: "Projects Built", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
          { title: "Uptime", value: "99.9%", description: "Reliability", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
          { title: "Support", value: "24/7", description: "Dedicated Team", imageUrl: "", tag: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "gallery":
      return {
        id: uid,
        type,
        visible: true,
        title: "Visual Gallery",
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
          { title: "Studio View", description: "", imageUrl: PHOTO_PRESETS[0].url, tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Headquarters", description: "", imageUrl: PHOTO_PRESETS[1].url, tag: "", value: "", linkText: "", linkUrl: "#" },
          { title: "Landscape", description: "", imageUrl: PHOTO_PRESETS[5].url, tag: "", value: "", linkText: "", linkUrl: "#" },
        ],
      };
    case "latest-news":
      return {
        id: uid,
        type,
        visible: true,
        title: "Latest News & Updates",
        subtitle: "Automatically displays published articles from your Admin Dashboard.",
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
        title: "Ready to Get Started?",
        subtitle: "Sign in to your Admin Dashboard to customize content and manage data.",
        imageUrl: "",
        overlayOpacity: 0,
        align: "center",
        columns: 3,
        ctaText: "Open Dashboard",
        ctaHref: "/admin",
        secondaryCtaText: "",
        secondaryCtaHref: "#",
        items: [],
      };
  }
}

export function initProjectStudio({ api, unwrap, showBanner, logActivity, onProjectBuilt, escapeHtml }) {
  const studio = {
    step: 1,
    blocks: [],
    selectedBlockId: null,
    cruds: [],
    lastBuildResult: null,
  };

  const $ = (id) => document.getElementById(id);

  function setStep(stepNum) {
    studio.step = Number(stepNum);
    document.querySelectorAll("#studio-stepper .step-pill").forEach((pill) => {
      pill.classList.toggle("active", Number(pill.dataset.step) === studio.step);
    });
    document.querySelectorAll(".studio-step").forEach((pane) => {
      pane.classList.toggle("active", pane.id === `studio-step-${studio.step}`);
    });
    if (studio.step === 2) renderCanvasAndInspector();
    if (studio.step === 3) renderAdminPreview();
    if (studio.step === 4) renderSummary();
  }

  function collectBlueprint() {
    const projectName = $("st-project-name").value.trim() || "my-laravel-portal";
    const siteTitle = $("st-site-title").value.trim() || projectName;
    const parentDir = $("st-parent-dir").value.trim();
    const entryRadio = document.querySelector('input[name="st-entry"]:checked');
    const entryPoint = entryRadio ? entryRadio.value : "landing";
    const widgets = Array.from(
      document.querySelectorAll("#st-admin-widgets input:checked")
    ).map((el) => el.value);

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
        database: $("st-db-name").value.trim() || projectName.replace(/[^a-zA-Z0-9_]/g, "_"),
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
        enabled: $("st-landing-enabled").checked || entryPoint === "landing",
        blocks: studio.blocks,
      },
      admin: {
        enabled: $("st-admin-enabled").checked,
        manageUsers: $("st-admin-users").checked,
        manageLandingContent: $("st-admin-landing").checked,
        manageArticles: $("st-admin-articles").checked,
        widgets: widgets.length ? widgets : ["kpi-stats"],
      },
      cruds: studio.cruds
        .filter((c) => c.name.trim())
        .map((c) => ({
          name: c.name.trim(),
          showInAdmin: c.showInAdmin,
          api: c.api,
          fields: c.fieldsSpec
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean)
            .map((part) => {
              const [n, t = "string", opt] = part.split(":").map((s) => s.trim());
              return { name: n, type: t, required: opt !== "nullable" };
            }),
        })),
    };
  }

  function renderCanvasAndInspector() {
    renderCanvas();
    renderInspector();
  }

  function renderCanvas() {
    const canvas = $("figma-canvas");
    if (studio.blocks.length === 0) {
      canvas.innerHTML =
        '<div style="padding:48px;text-align:center;color:#64748b;">Canvas is empty. Click any block in the left palette to add it.</div>';
      return;
    }

    canvas.innerHTML = "";
    studio.blocks.forEach((b, idx) => {
      const wrap = document.createElement("div");
      wrap.className = `canvas-block ${studio.selectedBlockId === b.id ? "selected" : ""} ${b.visible ? "" : "hidden-block"}`;
      wrap.dataset.blockId = b.id;

      const bar = `
        <div class="canvas-block-bar">
          <span>${escapeHtml(b.type)}</span>
          <button type="button" data-act="up" data-idx="${idx}" title="Move Up">&uarr;</button>
          <button type="button" data-act="down" data-idx="${idx}" title="Move Down">&darr;</button>
          <button type="button" data-act="dup" data-idx="${idx}" title="Duplicate">Copy</button>
          <button type="button" data-act="del" data-idx="${idx}" title="Delete">&times;</button>
        </div>
      `;

      wrap.innerHTML = bar + renderBlockPreviewHtml(b);
      wrap.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-act]");
        if (btn) {
          e.stopPropagation();
          handleBlockAction(btn.dataset.act, Number(btn.dataset.idx));
          return;
        }
        studio.selectedBlockId = b.id;
        renderCanvasAndInspector();
      });
      canvas.appendChild(wrap);
    });
  }

  function renderBlockPreviewHtml(b) {
    const colsStyle = `grid-template-columns: repeat(${b.columns || 3}, minmax(0, 1fr));`;
    const alignStyle = `text-align: ${b.align || "center"};`;

    if (b.type === "hero-full-image") {
      const opacity = (b.overlayOpacity ?? 55) / 100;
      const bg = b.imageUrl ? `background-image:url('${escapeHtml(b.imageUrl)}')` : "";
      return `
        <div class="pv-hero-full" style="${bg}">
          <div class="pv-hero-overlay" style="background:rgba(15,23,42,${opacity});"></div>
          <div class="pv-hero-inner" style="${alignStyle}">
            <h2>${escapeHtml(b.title)}</h2>
            <p style="${b.align === "center" ? "margin-inline:auto;" : ""}">${escapeHtml(b.subtitle)}</p>
            ${b.ctaText ? `<span class="pv-cta-btn">${escapeHtml(b.ctaText)}</span>` : ""}
          </div>
        </div>`;
    }

    if (b.type === "hero-split") {
      return `
        <div class="pv-section" style="background:#f8fafc;">
          <div class="pv-grid" style="grid-template-columns:1fr 1fr;align-items:center;margin-top:0;">
            <div>
              <h3 style="font-size:20px;">${escapeHtml(b.title)}</h3>
              <p class="pv-sub">${escapeHtml(b.subtitle)}</p>
              ${b.ctaText ? `<span class="pv-cta-btn">${escapeHtml(b.ctaText)}</span>` : ""}
            </div>
            <div class="pv-card">
              ${b.imageUrl ? `<img src="${escapeHtml(b.imageUrl)}" style="height:140px;" alt="">` : '<div style="height:140px;display:grid;place-items:center;color:#94a3b8;">Image</div>'}
            </div>
          </div>
        </div>`;
    }

    if (b.type === "hero-minimal") {
      return `
        <div class="pv-section" style="padding:36px 24px;${alignStyle}">
          <h3 style="font-size:22px;">${escapeHtml(b.title)}</h3>
          <p class="pv-sub">${escapeHtml(b.subtitle)}</p>
          ${b.ctaText ? `<span class="pv-cta-btn">${escapeHtml(b.ctaText)}</span>` : ""}
        </div>`;
    }

    if (b.type === "picture-cards" || b.type === "gallery") {
      const cards = (b.items || [])
        .map(
          (item) => `
          <div class="pv-card">
            ${item.imageUrl ? `<img src="${escapeHtml(item.imageUrl)}" alt="">` : '<div style="height:92px;background:#f1f5f9;display:grid;place-items:center;font-size:11px;color:#94a3b8;">Picture</div>'}
            <div class="pv-card-body">
              ${item.tag ? `<span class="pv-tag">${escapeHtml(item.tag)}</span>` : ""}
              <h4>${escapeHtml(item.title)}</h4>
              ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
            </div>
          </div>`
        )
        .join("");
      return `
        <div class="pv-section">
          <h3 style="${alignStyle}">${escapeHtml(b.title)}</h3>
          ${b.subtitle ? `<p class="pv-sub" style="${alignStyle}">${escapeHtml(b.subtitle)}</p>` : ""}
          <div class="pv-grid" style="${colsStyle}">${cards}</div>
        </div>`;
    }

    if (b.type === "feature-cards") {
      const cards = (b.items || [])
        .map(
          (item) => `
          <div class="pv-card" style="padding:12px;">
            <h4 style="margin:0 0 4px;font-size:13px;">${escapeHtml(item.title)}</h4>
            <p style="margin:0;font-size:11px;color:#64748b;">${escapeHtml(item.description)}</p>
          </div>`
        )
        .join("");
      return `
        <div class="pv-section" style="background:#f8fafc;">
          <h3 style="${alignStyle}">${escapeHtml(b.title)}</h3>
          <div class="pv-grid" style="${colsStyle}">${cards}</div>
        </div>`;
    }

    if (b.type === "stats-strip") {
      const stats = (b.items || [])
        .map(
          (s) => `
          <div style="text-align:center;">
            <div style="font-size:20px;font-weight:700;">${escapeHtml(s.value || s.title)}</div>
            <div style="font-size:11px;color:#cbd5e1;">${escapeHtml(s.description || s.title)}</div>
          </div>`
        )
        .join("");
      return `
        <div class="pv-section" style="background:#0f172a;color:#fff;">
          <div class="pv-grid" style="${colsStyle}margin-top:0;">${stats}</div>
        </div>`;
    }

    if (b.type === "latest-news") {
      return `
        <div class="pv-section" style="background:#f8fafc;">
          <h3>${escapeHtml(b.title)}</h3>
          <p class="pv-sub">Dynamic block — automatically renders articles created in Admin Dashboard.</p>
          <div class="pv-grid" style="grid-template-columns:repeat(3,1fr);">
            <div class="pv-card" style="padding:12px;"><div style="font-size:11px;color:#94a3b8;">DB Article #1</div><h4 style="margin:4px 0 0;font-size:12px;">Live from Articles Table</h4></div>
            <div class="pv-card" style="padding:12px;"><div style="font-size:11px;color:#94a3b8;">DB Article #2</div><h4 style="margin:4px 0 0;font-size:12px;">Managed in Admin</h4></div>
            <div class="pv-card" style="padding:12px;"><div style="font-size:11px;color:#94a3b8;">DB Article #3</div><h4 style="margin:4px 0 0;font-size:12px;">Auto Paginated</h4></div>
          </div>
        </div>`;
    }

    return `
      <div class="pv-section" style="text-align:center;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:24px;">
          <h3>${escapeHtml(b.title)}</h3>
          <p class="pv-sub">${escapeHtml(b.subtitle)}</p>
          ${b.ctaText ? `<span class="pv-cta-btn">${escapeHtml(b.ctaText)}</span>` : ""}
        </div>
      </div>`;
  }

  function handleBlockAction(action, idx) {
    if (action === "up" && idx > 0) {
      [studio.blocks[idx - 1], studio.blocks[idx]] = [studio.blocks[idx], studio.blocks[idx - 1]];
    } else if (action === "down" && idx < studio.blocks.length - 1) {
      [studio.blocks[idx + 1], studio.blocks[idx]] = [studio.blocks[idx], studio.blocks[idx + 1]];
    } else if (action === "dup") {
      const clone = JSON.parse(JSON.stringify(studio.blocks[idx]));
      clone.id = `${clone.type}-${Math.random().toString(36).slice(2, 6)}`;
      studio.blocks.splice(idx + 1, 0, clone);
      studio.selectedBlockId = clone.id;
    } else if (action === "del") {
      const removed = studio.blocks.splice(idx, 1)[0];
      if (studio.selectedBlockId === removed?.id) {
        studio.selectedBlockId = studio.blocks[0]?.id || null;
      }
    }
    renderCanvasAndInspector();
  }

  function renderInspector() {
    const pane = $("figma-inspector");
    const block = studio.blocks.find((b) => b.id === studio.selectedBlockId);
    if (!block) {
      pane.innerHTML =
        '<div class="figma-pane-title">Inspector</div><p class="muted" style="font-size:12.5px;">Select a block on the canvas to customize its content, image, overlay, and cards.</p>';
      return;
    }

    const supportsImage = ["hero-full-image", "hero-split"].includes(block.type);
    const supportsOverlay = block.type === "hero-full-image";
    const supportsItems = ["picture-cards", "feature-cards", "stats-strip", "gallery"].includes(block.type);
    const supportsCta = ["hero-full-image", "hero-split", "hero-minimal", "cta-banner"].includes(block.type);

    pane.innerHTML = `
      <div class="figma-pane-title">Inspector · ${escapeHtml(block.type)}</div>
      <label class="field">
        <span>Heading / Title</span>
        <input type="text" id="ins-title" value="${escapeHtml(block.title)}" />
      </label>
      <label class="field">
        <span>Subtitle</span>
        <input type="text" id="ins-subtitle" value="${escapeHtml(block.subtitle)}" />
      </label>
      <div class="field-row">
        <label class="field">
          <span>Alignment</span>
          <select id="ins-align">
            <option value="center" ${block.align === "center" ? "selected" : ""}>Center</option>
            <option value="left" ${block.align === "left" ? "selected" : ""}>Left</option>
          </select>
        </label>
        ${
          supportsItems
            ? `<label class="field">
                <span>Columns</span>
                <select id="ins-cols">
                  ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${block.columns === n ? "selected" : ""}>${n} Col</option>`).join("")}
                </select>
              </label>`
            : ""
        }
      </div>
      ${
        supportsImage
          ? `<label class="field">
              <span>Background / Hero Image URL</span>
              <input type="text" id="ins-image" value="${escapeHtml(block.imageUrl || "")}" placeholder="https://..." />
            </label>
            <div class="field">
              <span>Quick Photo Presets</span>
              <div class="preset-photos">
                ${PHOTO_PRESETS.map(
                  (p) =>
                    `<button type="button" class="preset-photo-btn" data-preset-url="${escapeHtml(p.url)}" title="${escapeHtml(p.label)}"><img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.label)}"></button>`
                ).join("")}
              </div>
            </div>`
          : ""
      }
      ${
        supportsOverlay
          ? `<label class="field">
              <span>Dark Overlay Opacity (${block.overlayOpacity ?? 55}%)</span>
              <input type="range" id="ins-overlay" min="0" max="90" value="${block.overlayOpacity ?? 55}" />
            </label>`
          : ""
      }
      ${
        supportsCta
          ? `<div class="field-row">
              <label class="field"><span>Button Text</span><input type="text" id="ins-cta-text" value="${escapeHtml(block.ctaText || "")}" /></label>
              <label class="field"><span>Button Link</span><input type="text" id="ins-cta-href" value="${escapeHtml(block.ctaHref || "#")}" /></label>
            </div>`
          : ""
      }
      ${
        supportsItems
          ? `<div class="field">
              <div class="field-label-row">
                <span>Cards / Items (${(block.items || []).length})</span>
                <button type="button" class="btn btn-sm btn-outline" id="btn-ins-add-item">+ Add Card</button>
              </div>
              <div id="ins-items-list" class="stack-list"></div>
            </div>`
          : ""
      }
      <label class="inline-check">
        <input type="checkbox" id="ins-visible" ${block.visible ? "checked" : ""} /> Visible on Landing Page
      </label>
    `;

    $("ins-title").addEventListener("input", (e) => { block.title = e.target.value; renderCanvas(); });
    $("ins-subtitle").addEventListener("input", (e) => { block.subtitle = e.target.value; renderCanvas(); });
    $("ins-align").addEventListener("change", (e) => { block.align = e.target.value; renderCanvas(); });
    $("ins-visible").addEventListener("change", (e) => { block.visible = e.target.checked; renderCanvas(); });

    if ($("ins-cols")) {
      $("ins-cols").addEventListener("change", (e) => { block.columns = Number(e.target.value); renderCanvas(); });
    }
    if ($("ins-image")) {
      $("ins-image").addEventListener("input", (e) => { block.imageUrl = e.target.value; renderCanvas(); });
      pane.querySelectorAll("[data-preset-url]").forEach((btn) => {
        btn.addEventListener("click", () => {
          block.imageUrl = btn.dataset.presetUrl;
          $("ins-image").value = block.imageUrl;
          renderCanvas();
        });
      });
    }
    if ($("ins-overlay")) {
      $("ins-overlay").addEventListener("input", (e) => {
        block.overlayOpacity = Number(e.target.value);
        renderCanvas();
      });
    }
    if ($("ins-cta-text")) {
      $("ins-cta-text").addEventListener("input", (e) => { block.ctaText = e.target.value; renderCanvas(); });
      $("ins-cta-href").addEventListener("input", (e) => { block.ctaHref = e.target.value; });
    }

    if (supportsItems) {
      const itemsContainer = $("ins-items-list");
      (block.items || []).forEach((item, idx) => {
        const box = document.createElement("div");
        box.className = "inspector-card-item";
        box.innerHTML = `
          <div class="field-label-row">
            <strong style="font-size:11.5px;">Item #${idx + 1}</strong>
            <button type="button" class="btn btn-sm btn-ghost" data-del-item="${idx}">&times;</button>
          </div>
          <input type="text" placeholder="Title" value="${escapeHtml(item.title)}" data-i="${idx}" data-k="title" />
          ${
            block.type === "stats-strip"
              ? `<input type="text" placeholder="Metric Value (e.g. 12,400+)" value="${escapeHtml(item.value || "")}" data-i="${idx}" data-k="value" />`
              : `<input type="text" placeholder="Description" value="${escapeHtml(item.description || "")}" data-i="${idx}" data-k="description" />`
          }
          ${
            block.type === "picture-cards" || block.type === "gallery"
              ? `<input type="text" placeholder="Image URL" value="${escapeHtml(item.imageUrl || "")}" data-i="${idx}" data-k="imageUrl" />`
              : ""
          }
          ${
            block.type === "picture-cards"
              ? `<input type="text" placeholder="Tag badge" value="${escapeHtml(item.tag || "")}" data-i="${idx}" data-k="tag" />`
              : ""
          }
        `;
        itemsContainer.appendChild(box);
      });

      itemsContainer.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", () => {
          block.items[Number(inp.dataset.i)][inp.dataset.k] = inp.value;
          renderCanvas();
        });
      });

      itemsContainer.querySelectorAll("[data-del-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          block.items.splice(Number(btn.dataset.delItem), 1);
          renderCanvasAndInspector();
        });
      });

      $("btn-ins-add-item").addEventListener("click", () => {
        block.items.push({
          title: `New Card ${block.items.length + 1}`,
          description: "Card description editable in Admin.",
          imageUrl: PHOTO_PRESETS[block.items.length % PHOTO_PRESETS.length].url,
          tag: "New",
          value: "100+",
          linkText: "",
          linkUrl: "#",
        });
        renderCanvasAndInspector();
      });
    }
  }

  function renderCrudList() {
    const container = $("st-crud-list");
    if (studio.cruds.length === 0) {
      container.innerHTML = '<p class="muted" style="font-size:12px;">No custom CRUD added yet. Click "+ Add CRUD" if you want initial CRUD modules.</p>';
      renderAdminPreview();
      return;
    }

    container.innerHTML = "";
    studio.cruds.forEach((c, idx) => {
      const card = document.createElement("div");
      card.className = "inspector-card-item";
      card.innerHTML = `
        <div class="field-row">
          <input type="text" placeholder="Resource (e.g. Product)" value="${escapeHtml(c.name)}" data-ci="${idx}" data-ck="name" />
          <input type="text" placeholder="name:string,price:decimal" value="${escapeHtml(c.fieldsSpec)}" data-ci="${idx}" data-ck="fieldsSpec" />
          <button type="button" class="btn btn-sm btn-ghost" data-del-crud="${idx}">&times;</button>
        </div>
        <div class="field-row" style="font-size:12px;">
          <label class="inline-check"><input type="checkbox" ${c.showInAdmin ? "checked" : ""} data-ci="${idx}" data-ck="showInAdmin" /> Link in Admin Sidebar</label>
          <label class="inline-check"><input type="checkbox" ${c.api ? "checked" : ""} data-ci="${idx}" data-ck="api" /> API-only JSON</label>
        </div>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const i = Number(inp.dataset.ci);
        const k = inp.dataset.ck;
        studio.cruds[i][k] = inp.type === "checkbox" ? inp.checked : inp.value;
        renderAdminPreview();
      });
    });

    container.querySelectorAll("[data-del-crud]").forEach((btn) => {
      btn.addEventListener("click", () => {
        studio.cruds.splice(Number(btn.dataset.delCrud), 1);
        renderCrudList();
      });
    });

    renderAdminPreview();
  }

  function renderAdminPreview() {
    const bp = collectBlueprint();
    const preview = $("st-admin-preview");
    if (!bp.admin.enabled) {
      preview.innerHTML =
        '<div style="grid-column:1/-1;padding:40px;text-align:center;" class="muted">Admin Dashboard is disabled.</div>';
      return;
    }

    const nav = ['<div class="admin-pv-link" style="color:var(--primary);">Dashboard Overview</div>'];
    if (bp.admin.manageLandingContent) nav.push('<div class="admin-pv-link">Landing Page CMS</div>');
    if (bp.admin.manageUsers) nav.push('<div class="admin-pv-link">User Management</div>');
    if (bp.admin.manageArticles) nav.push('<div class="admin-pv-link">Articles / News</div>');
    for (const c of bp.cruds) {
      if (c.showInAdmin && !c.api) nav.push(`<div class="admin-pv-link">${escapeHtml(c.name)}s</div>`);
    }

    const kpis = bp.admin.widgets.includes("kpi-stats")
      ? `<div class="admin-pv-kpis">
          <div class="admin-pv-kpi">Total Users<strong>1</strong></div>
          <div class="admin-pv-kpi">Landing Blocks<strong>${bp.landing.blocks.length}</strong></div>
          ${bp.cruds.map((c) => `<div class="admin-pv-kpi">${escapeHtml(c.name)}s<strong>0</strong></div>`).join("")}
        </div>`
      : "";

    const quick = bp.admin.widgets.includes("quick-actions")
      ? `<div class="admin-pv-kpi"><strong>Quick Actions</strong><span class="muted">Edit Landing Page · Manage Users${bp.cruds.length ? " · Manage CRUDs" : ""}</span></div>`
      : "";

    const recent = bp.admin.widgets.includes("recent-users")
      ? `<div class="admin-pv-kpi"><strong>Recent Users</strong><span class="muted">${escapeHtml(bp.auth.adminName)} (${escapeHtml(bp.auth.adminEmail)})</span></div>`
      : "";

    preview.innerHTML = `
      <div class="admin-pv-sidebar">
        <strong style="margin-bottom:6px;">${escapeHtml(bp.siteTitle)}</strong>
        ${nav.join("")}
      </div>
      <div class="admin-pv-main">
        <strong style="font-size:13px;">Dashboard Overview</strong>
        ${kpis}
        ${quick}
        ${recent}
      </div>
    `;
  }

  function renderSummary() {
    const bp = collectBlueprint();
    $("st-summary").innerHTML = `
      <div class="stack-item"><span>Project</span><strong>${escapeHtml(bp.projectName)} (${escapeHtml(bp.siteTitle)})</strong></div>
      <div class="stack-item"><span>Destination</span><code>${escapeHtml(bp.parentDir || "(Not selected — go back to Step 1)")}</code></div>
      <div class="stack-item"><span>Entry Route (<code>/</code>)</span><strong>${bp.entryPoint === "landing" ? "Landing Page (/)" : "Login Page (/login)"}</strong></div>
      <div class="stack-item"><span>Database</span><strong>${escapeHtml(bp.database.driver)} · ${escapeHtml(bp.database.database)} (${bp.database.runMigrations ? "Auto Migrate & Seed" : "Manual Migrate"})</strong></div>
      <div class="stack-item"><span>Admin Account</span><code>${escapeHtml(bp.auth.adminEmail)} / ${escapeHtml(bp.auth.adminPassword)}</code></div>
      <div class="stack-item"><span>Landing Canvas Blocks</span><strong>${bp.landing.blocks.length} block(s)</strong></div>
      <div class="stack-item"><span>Admin Modules</span><strong>${[bp.admin.manageLandingContent && "Landing CMS", bp.admin.manageUsers && "Users", bp.admin.manageArticles && "Articles"].filter(Boolean).join(", ") || "Basic"}</strong></div>
      <div class="stack-item"><span>Custom CRUDs</span><strong>${bp.cruds.map((c) => c.name).join(", ") || "None"}</strong></div>
    `;
  }

  async function buildFullBlueprint() {
    const bp = collectBlueprint();
    if (!bp.parentDir) {
      showBanner("Select a destination parent folder in Step 1 first.", "warn");
      setStep(1);
      return;
    }

    const btn = $("btn-st-build");
    const logEl = $("st-build-log");
    btn.disabled = true;
    btn.textContent = "Building Project...";
    $("st-launch-card").classList.add("hidden");
    logEl.textContent = `[start] Building "${bp.projectName}"...\n`;

    const unsub = api.onBlueprintProgress((stepMsg) => {
      logEl.textContent += `[step] ${stepMsg}\n`;
      logEl.scrollTop = logEl.scrollHeight;
    });

    try {
      const res = unwrap(await api.buildBlueprint(bp));
      studio.lastBuildResult = res;
      logEl.textContent += `\n[done] Generated ${res.generatedFiles.length} file(s) at ${res.projectPath}\n`;
      if (res.migrationsRan) {
        logEl.textContent += `[db] Migrations & Seeders succeeded!\n`;
      } else if (res.migrationWarning) {
        logEl.textContent += `[warn] Auto-migrate skipped/warning: ${res.migrationWarning}\n`;
      }
      if (res.adminCredentials) {
        logEl.textContent += `[admin] Email: ${res.adminCredentials.email} | Password: ${res.adminCredentials.password}\n`;
      }

      $("st-launch-info").textContent = res.adminCredentials
        ? `Ready at ${res.projectPath} — Admin Login: ${res.adminCredentials.email} / ${res.adminCredentials.password}`
        : `Ready at ${res.projectPath}`;
      $("st-launch-card").classList.remove("hidden");
      showBanner(`Project "${res.projectName}" built successfully!`, "success");
      logActivity(`Built full-stack project "${res.projectName}" (${res.generatedFiles.length} files).`);
      await onProjectBuilt(res.projectPath);
    } catch (err) {
      logEl.textContent += `\n[error] ${err.message}\n`;
      showBanner(err.message, "error");
    } finally {
      unsub();
      btn.disabled = false;
      btn.textContent = "Build Full Project Now";
    }
  }

  // Initialize default landing blocks
  studio.blocks = [
    createBlockTemplate("hero-full-image"),
    createBlockTemplate("picture-cards"),
    createBlockTemplate("stats-strip"),
    createBlockTemplate("cta-banner"),
  ];
  studio.selectedBlockId = studio.blocks[0].id;

  // Auto-sync DB name & site title from project name
  $("st-project-name").addEventListener("input", (e) => {
    const val = e.target.value.trim();
    if (val) {
      $("st-db-name").value = val.toLowerCase().replace(/[^a-z0-9_]/g, "_");
      $("st-site-title").value = val
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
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

  // Step navigation
  document.querySelectorAll("#studio-stepper .step-pill").forEach((pill) => {
    pill.addEventListener("click", () => setStep(pill.dataset.step));
  });
  document.querySelectorAll("[data-goto-step]").forEach((btn) => {
    btn.addEventListener("click", () => setStep(btn.dataset.gotoStep));
  });

  // Palette buttons
  document.querySelectorAll("[data-add-block]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const b = createBlockTemplate(btn.dataset.addBlock);
      studio.blocks.push(b);
      studio.selectedBlockId = b.id;
      renderCanvasAndInspector();
    });
  });

  $("btn-vp-desktop").addEventListener("click", () => {
    $("figma-canvas").classList.remove("mobile-vp");
    $("btn-vp-desktop").classList.add("active-vp");
    $("btn-vp-mobile").classList.remove("active-vp");
  });
  $("btn-vp-mobile").addEventListener("click", () => {
    $("figma-canvas").classList.add("mobile-vp");
    $("btn-vp-mobile").classList.add("active-vp");
    $("btn-vp-desktop").classList.remove("active-vp");
  });
  $("btn-st-reset-blocks").addEventListener("click", () => {
    studio.blocks = [
      createBlockTemplate("hero-full-image"),
      createBlockTemplate("picture-cards"),
      createBlockTemplate("stats-strip"),
      createBlockTemplate("cta-banner"),
    ];
    studio.selectedBlockId = studio.blocks[0].id;
    renderCanvasAndInspector();
  });

  // Admin & CRUD step bindings
  ["st-admin-enabled", "st-admin-landing", "st-admin-users", "st-admin-articles"].forEach((id) => {
    $(id).addEventListener("change", renderAdminPreview);
  });
  document.querySelectorAll("#st-admin-widgets input").forEach((cb) => {
    cb.addEventListener("change", renderAdminPreview);
  });

  $("btn-st-add-crud").addEventListener("click", () => {
    studio.cruds.push({
      name: studio.cruds.length === 0 ? "Product" : `Item${studio.cruds.length + 1}`,
      fieldsSpec: "name:string,price:decimal,description:text:nullable",
      showInAdmin: true,
      api: false,
    });
    renderCrudList();
  });

  $("btn-st-build").addEventListener("click", buildFullBlueprint);
  $("btn-st-open-folder").addEventListener("click", async () => {
    if (studio.lastBuildResult?.projectPath) {
      await api.openFolder(studio.lastBuildResult.projectPath);
    }
  });
  $("btn-st-launch-server").addEventListener("click", async () => {
    if (!studio.lastBuildResult?.projectPath) return;
    try {
      const s = unwrap(await api.startServer(studio.lastBuildResult.projectPath, 8000));
      showBanner(`Laravel server running at ${s.url}`, "success");
    } catch (err) {
      showBanner(err.message, "error");
    }
  });

  renderCrudList();
  return { setStep };
}
