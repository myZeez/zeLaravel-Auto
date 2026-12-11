<x-layout.admin title="Dashboard Overview">
    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <x-ui.stat-card label="Total Users" :value="(string) ($summary['total_users'] ?? 0)" trend="+12%" />
        <x-ui.stat-card label="Total Articles" :value="(string) ($summary['total_articles'] ?? 0)" trend="+4%" />
        <x-ui.stat-card label="System Status" value="Healthy" />
        <x-ui.stat-card label="Last Sync" :value="substr($summary['generated_at'] ?? 'Now', 0, 10)" />
    </div>

    <div class="mt-8">
        <x-ui.card title="Quick Start" subtitle="Your zeLaravel Admin Dashboard is ready.">
            <p class="text-sm text-slate-600">
                Use <code class="rounded bg-slate-100 px-1.5 py-0.5 text-xs">ze add</code> or
                <code class="rounded bg-slate-100 px-1.5 py-0.5 text-xs">ze make:crud</code> to expand this dashboard.
            </p>
        </x-ui.card>
    </div>
</x-layout.admin>
