import { ZeLaravelError } from "../../core/errors.js";
import {
  ALLOWED_DATA_PROVIDERS,
  type DataBindingDefinition,
} from "../../validators/manifest.validator.js";

export interface GeneratedProviderFile {
  destination: string;
  content: string;
  providerClass: string;
}

const PROVIDER_DEFAULTS: Record<string, { model: string; defaultMethod: string }> = {
  ArticleDataProvider: { model: "Article", defaultMethod: "paginate" },
  LatestNewsProvider: { model: "Article", defaultMethod: "getData" },
  UserDataProvider: { model: "User", defaultMethod: "paginate" },
  CategoryDataProvider: { model: "Category", defaultMethod: "all" },
  ProductDataProvider: { model: "Product", defaultMethod: "paginate" },
  DashboardDataProvider: { model: "User", defaultMethod: "getSummary" },
  PageDataProvider: { model: "Article", defaultMethod: "getData" },
  StatDataProvider: { model: "User", defaultMethod: "getStats" },
};

export class DataBindingEngine {
  public validateBinding(binding: DataBindingDefinition): void {
    if (!ALLOWED_DATA_PROVIDERS.has(binding.provider)) {
      throw new ZeLaravelError({
        code: "ZL014",
        message: `Data provider "${binding.provider}" is not registered in the allowed Provider Registry.`,
        details: { allowedProviders: Array.from(ALLOWED_DATA_PROVIDERS) },
        resolution: "Use a registered data provider class.",
      });
    }
  }

  public generateProviderFile(binding: DataBindingDefinition): GeneratedProviderFile {
    this.validateBinding(binding);
    const meta = PROVIDER_DEFAULTS[binding.provider] ?? {
      model: binding.model ?? "Article",
      defaultMethod: binding.method,
    };
    const modelName = binding.model ?? meta.model;
    const perPage = Number(binding.parameters?.per_page ?? 10);
    const limit = Number(binding.parameters?.limit ?? 6);

    const methods: string[] = [];

    if (binding.provider === "DashboardDataProvider" || binding.provider === "StatDataProvider") {
      methods.push(`    public function ${binding.method}(): array
    {
        return [
            'total_users' => class_exists(\\App\\Models\\User::class) ? \\App\\Models\\User::count() : 0,
            'total_articles' => class_exists(\\App\\Models\\Article::class) ? \\App\\Models\\Article::count() : 0,
            'generated_at' => now()->toDateTimeString(),
        ];
    }`);
    } else if (binding.method === "paginate") {
      methods.push(`    public function paginate(int $perPage = ${perPage})
    {
        return \\App\\Models\\${modelName}::query()
            ->latest()
            ->paginate($perPage);
    }`);
    } else if (binding.method === "all") {
      methods.push(`    public function all()
    {
        return \\App\\Models\\${modelName}::query()->latest()->get();
    }`);
    } else {
      methods.push(`    public function ${binding.method}(int $limit = ${limit})
    {
        return \\App\\Models\\${modelName}::query()
            ->latest()
            ->limit($limit)
            ->get();
    }`);
    }

    const content = `<?php

namespace App\\DataProviders;

class ${binding.provider}
{
${methods.join("\n\n")}
}
`;

    return {
      destination: `app/DataProviders/${binding.provider}.php`,
      content,
      providerClass: `App\\DataProviders\\${binding.provider}`,
    };
  }
}
