@props([
    'heading' => 'Core Capabilities',
    'columns' => 3,
    'features' => [
        ['title' => 'Modular Architecture', 'description' => 'Assemble screens and backend modules cleanly without repetitive boilerplate.'],
        ['title' => 'Consistent Design', 'description' => 'Minimalist typography, spacing, and color tokens across every component.'],
        ['title' => 'Safe Workflows', 'description' => 'Predictable migrations, file ownership tracking, and conflict protection.'],
    ],
])

<section id="features" class="border-t border-slate-100 bg-white py-16 sm:py-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900">{{ $heading }}</h2>
        <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-{{ $columns }}">
            @foreach ($features as $feature)
                <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                    <h3 class="text-base font-semibold text-slate-900">{{ $feature['title'] }}</h3>
                    <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ $feature['description'] }}</p>
                </div>
            @endforeach
        </div>
    </div>
</section>
