import fs from "node:fs";
import path from "node:path";
import { LaravelAdapterRegistry } from "../../adapters/laravel/laravel.adapter.js";
import { ZeLaravelError } from "../../core/errors.js";
import { FileManager } from "../../managers/file.manager.js";
import { InventoryManager } from "../../managers/inventory.manager.js";
import { ProjectManager } from "../../managers/project.manager.js";
import { toKebabCase, toPascalCase, toTitleCase } from "../../utils/strings.js";
import {
  PageConfigSchema,
  type DataBindingDefinition,
  type PageConfiguration,
} from "../../validators/manifest.validator.js";
import { InstallationEngine } from "../installation/installation.engine.js";
import { TransactionManager } from "../installation/transaction.manager.js";
import { DataBindingEngine } from "../integration/data-binding.engine.js";
import { RouteIntegrator } from "../integration/route.integrator.js";

export interface PagePreviewSummary {
  page: PageConfiguration;
  layout: string;
  sections: Array<{ order: number; component: string; variant?: string }>;
  totalSections: number;
  missingDependencies: string[];
  status: "Ready" | "Missing Dependencies";
}

export interface PageBuildResult {
  dryRun: boolean;
  pageId: string;
  bladePath: string;
  controllerPath?: string;
  routePath?: string;
  installedDependencies: string[];
}

export class PageEngine {
  private readonly projectManager = new ProjectManager();
  private readonly fileManager = new FileManager(this.projectManager);
  private readonly txManager = new TransactionManager();
  private readonly dataBindingEngine = new DataBindingEngine();
  private readonly routeIntegrator = new RouteIntegrator();
  private readonly adapterRegistry = new LaravelAdapterRegistry();

  constructor(private readonly inventoryManager: InventoryManager) {}

  private getPageConfigPath(projectRoot: string, pageId: string): string {
    const slug = toKebabCase(pageId);
    return path.join(this.projectManager.getPagesDir(projectRoot), `${slug}.json`);
  }

  public listPages(projectRoot: string): PageConfiguration[] {
    const dir = this.projectManager.getPagesDir(projectRoot);
    if (!fs.existsSync(dir)) return [];
    const pages: PageConfiguration[] = [];
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      pages.push(PageConfigSchema.parse(raw));
    }
    return pages;
  }

  public readPage(projectRoot: string, pageId: string): PageConfiguration {
    const p = this.getPageConfigPath(projectRoot, pageId);
    if (!fs.existsSync(p)) {
      throw new ZeLaravelError({
        code: "ZL002",
        message: `Page configuration "${pageId}" not found.`,
        resolution: `Create it first with "ze page create ${pageId}".`,
      });
    }
    const raw = JSON.parse(fs.readFileSync(p, "utf8"));
    const parsed = PageConfigSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ZeLaravelError({
        code: "ZL011",
        message: `Invalid page configuration at ${p}: ${parsed.error.message}`,
      });
    }
    return parsed.data;
  }

  public createPage(
    projectRoot: string,
    pageName: string,
    options: { layout?: string; route?: string; sections?: string[] } = {}
  ): PageConfiguration {
    this.projectManager.ensureInitialized(projectRoot);
    const id = toKebabCase(pageName);
    const layout = options.layout ?? "layout.public";

    // Validate layout exists in inventory
    this.inventoryManager.require(layout);

    const sections = (options.sections ?? []).map((compId, idx) => {
      this.inventoryManager.require(compId);
      return {
        id: `${compId.split(".").pop() ?? "section"}-${idx + 1}`,
        component: compId,
        order: idx + 1,
        props: {},
        bindings: [],
      };
    });

    const config: PageConfiguration = PageConfigSchema.parse({
      id,
      name: toTitleCase(pageName),
      layout,
      route: options.route ?? (id === "home" || id === "homepage" ? "/" : `/${id}`),
      sections,
    });

    const p = this.getPageConfigPath(projectRoot, id);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(config, null, 2) + "\n", "utf8");
    return config;
  }

  public addSection(
    projectRoot: string,
    pageId: string,
    componentId: string,
    props: Record<string, unknown> = {}
  ): PageConfiguration {
    const entry = this.inventoryManager.require(componentId);
    this.validateComponentProps(entry.manifest.id, entry.manifest.component?.props, props);

    const config = this.readPage(projectRoot, pageId);
    const nextOrder = config.sections.length + 1;
    config.sections.push({
      id: `${componentId.split(".").pop() ?? "section"}-${nextOrder}`,
      component: componentId,
      order: nextOrder,
      props,
      bindings: entry.manifest.bindings ?? [],
    });

    const p = this.getPageConfigPath(projectRoot, pageId);
    fs.writeFileSync(p, JSON.stringify(config, null, 2) + "\n", "utf8");
    return config;
  }

  public removeSection(
    projectRoot: string,
    pageId: string,
    componentId: string
  ): PageConfiguration {
    const config = this.readPage(projectRoot, pageId);
    const before = config.sections.length;
    config.sections = config.sections
      .filter((s) => s.component !== componentId && s.id !== componentId)
      .map((s, idx) => ({ ...s, order: idx + 1 }));

    if (config.sections.length === before) {
      throw new ZeLaravelError({
        code: "ZL002",
        message: `Section "${componentId}" not found on page "${pageId}".`,
      });
    }

    const p = this.getPageConfigPath(projectRoot, pageId);
    fs.writeFileSync(p, JSON.stringify(config, null, 2) + "\n", "utf8");
    return config;
  }

  public previewPage(projectRoot: string, pageId: string): PagePreviewSummary {
    const config = this.readPage(projectRoot, pageId);
    const installed = this.projectManager.readInstalledRegistry(projectRoot);
    const missing = new Set<string>();

    if (!installed.inventory[config.layout]) {
      missing.add(config.layout);
    }
    for (const sec of config.sections) {
      this.inventoryManager.require(sec.component);
      if (!installed.inventory[sec.component]) {
        missing.add(sec.component);
      }
    }

    const ordered = [...config.sections].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );

    return {
      page: config,
      layout: config.layout,
      sections: ordered.map((s, idx) => ({
        order: s.order ?? idx + 1,
        component: s.component,
        variant: s.variant,
      })),
      totalSections: ordered.length,
      missingDependencies: Array.from(missing),
      status: missing.size === 0 ? "Ready" : "Missing Dependencies",
    };
  }

  public async buildPage(
    projectRoot: string,
    pageId: string,
    options: { dryRun?: boolean; force?: boolean; installMissing?: boolean } = {}
  ): Promise<PageBuildResult> {
    this.projectManager.ensureInitialized(projectRoot);
    const config = this.readPage(projectRoot, pageId);
    const meta = this.projectManager.readProjectMetadata(projectRoot);
    const adapter = this.adapterRegistry.resolve(meta.framework.version);

    const requiredIds = [
      config.layout,
      ...config.sections.map((s) => s.component),
    ];

    const installed = this.projectManager.readInstalledRegistry(projectRoot);
    const missing = requiredIds.filter((id) => !installed.inventory[id]);
    const installedDependencies: string[] = [];

    if (missing.length > 0 && !options.dryRun && options.installMissing !== false) {
      const installEngine = new InstallationEngine(this.inventoryManager);
      const res = await installEngine.install(projectRoot, missing, {
        force: options.force,
      });
      installedDependencies.push(...res.installedIds);
    }

    // Collect bindings across all sections
    const allBindings: DataBindingDefinition[] = [];
    const sectionTags: string[] = [];

    const ordered = [...config.sections].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );

    for (const sec of ordered) {
      const entry = this.inventoryManager.require(sec.component);
      this.validateComponentProps(entry.manifest.id, entry.manifest.component?.props, sec.props);

      const tag =
        entry.manifest.component?.tag ??
        `x-${sec.component.replace(/^section\./, "sections.")}`;

      const bindings = [...(entry.manifest.bindings ?? []), ...(sec.bindings ?? [])];
      allBindings.push(...bindings);

      const attrParts: string[] = [];
      for (const [k, v] of Object.entries(sec.props ?? {})) {
        if (typeof v === "string") {
          attrParts.push(`${k}="${v.replace(/"/g, "&quot;")}"`);
        } else {
          attrParts.push(`:${k}='${JSON.stringify(v)}'`);
        }
      }
      for (const b of bindings) {
        attrParts.push(`:items="$${b.target}"`);
      }

      const attrsStr = attrParts.length > 0 ? `\n        ${attrParts.join("\n        ")}\n    ` : " ";
      sectionTags.push(`    <${tag}${attrsStr}/>`);
    }

    const layoutEntry = this.inventoryManager.require(config.layout);
    const layoutTag =
      layoutEntry.manifest.component?.tag ??
      `x-${config.layout}`;

    const bladeContent = `<${layoutTag} title="${config.name}">
${sectionTags.join("\n\n")}
</${layoutTag}>
`;

    const bladePath = `resources/views/pages/${config.id}.blade.php`;
    const controllerName = `${toPascalCase(config.id)}PageController`;
    const controllerPath = `app/Http/Controllers/Pages/${controllerName}.php`;
    const routePath = `routes/zeleravel/page-${config.id}.php`;

    if (options.dryRun) {
      return {
        dryRun: true,
        pageId: config.id,
        bladePath,
        controllerPath,
        routePath,
        installedDependencies: missing,
      };
    }

    const tx = this.txManager.begin(projectRoot, `page:build:${config.id}`);
    const ownership = this.projectManager.readOwnershipRegistry(projectRoot);
    const ownerTag = `page.${config.id}`;

    try {
      const writeFile = (dest: string, content: string): void => {
        const conflict = this.fileManager.inspectConflict(
          projectRoot,
          dest,
          ownerTag,
          "1.0.0",
          ownership
        );
        const res =
          conflict.state === "managed_modified" || conflict.state === "unmanaged_existing"
            ? options.force
              ? "backup_replace"
              : "cancel"
            : "backup_replace";
        this.fileManager.applyWrite(
          projectRoot,
          {
            destination: dest,
            operation: "create",
            content,
            owner: ownerTag,
            version: "1.0.0",
            conflict,
          },
          res,
          tx,
          ownership
        );
      };

      writeFile(bladePath, bladeContent);

      // Generate Data Providers & Page Controller
      const providerImports: string[] = [];
      const providerParams: string[] = [];
      const viewDataLines: string[] = [];
      const seenProviders = new Set<string>();

      for (const b of allBindings) {
        const generated = this.dataBindingEngine.generateProviderFile(b);
        if (!seenProviders.has(b.provider)) {
          seenProviders.add(b.provider);
          writeFile(generated.destination, generated.content);
          providerImports.push(`use ${generated.providerClass};`);
          const varName = `$${b.provider.charAt(0).toLowerCase()}${b.provider.slice(1)}`;
          providerParams.push(`${b.provider} ${varName}`);
          viewDataLines.push(`            '${b.target}' => ${varName}->${b.method}(),`);
        }
      }

      const controllerPhp = `<?php

namespace App\\Http\\Controllers\\Pages;

use App\\Http\\Controllers\\Controller;
${providerImports.join("\n")}
use Illuminate\\View\\View;

class ${controllerName} extends Controller
{
    public function __invoke(${providerParams.join(", ")}): View
    {
        return view('pages.${config.id}', [
${viewDataLines.join("\n")}
        ]);
    }
}
`;
      writeFile(controllerPath, controllerPhp);

      const routePhp = this.routeIntegrator.generateRouteFilePhp({
        file: routePath,
        group: { middleware: ["web"] },
        items: [
          {
            method: "GET",
            uri: config.route ?? `/${config.id}`,
            action: `App\\Http\\Controllers\\Pages\\${controllerName}`,
            name: `pages.${config.id}`,
          },
        ],
      });
      writeFile(routePath, routePhp);
      adapter.registerModularRouteLoader(projectRoot, tx);

      this.projectManager.writeOwnershipRegistry(projectRoot, ownership);
      tx.commit();

      return {
        dryRun: false,
        pageId: config.id,
        bladePath,
        controllerPath,
        routePath,
        installedDependencies,
      };
    } catch (error) {
      tx.rollback(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  private validateComponentProps(
    componentId: string,
    contractProps: Record<string, { type: string }> | undefined,
    providedProps: Record<string, unknown> | undefined
  ): void {
    if (!contractProps || !providedProps || Object.keys(contractProps).length === 0) {
      return;
    }
    for (const key of Object.keys(providedProps)) {
      if (!(key in contractProps)) {
        throw new ZeLaravelError({
          code: "ZL011",
          inventoryId: componentId,
          message: `Unknown prop "${key}" passed to component "${componentId}".`,
          details: { allowedProps: Object.keys(contractProps) },
          resolution: `Use only declared props: ${Object.keys(contractProps).join(", ")}`,
        });
      }
    }
  }
}
