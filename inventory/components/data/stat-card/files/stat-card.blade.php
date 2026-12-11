@props([
    'label',
    'value' => '0',
    'trend' => null,
    'trendUp' => true,
])

<div {{ $attributes->merge(['class' => 'rounded-xl border border-slate-200 bg-white p-6 shadow-xs']) }}>
    <p class="text-sm font-medium text-slate-500">{{ $label }}</p>
    <div class="mt-2 flex items-baseline justify-between gap-2">
        <p class="text-2xl font-semibold tracking-tight text-slate-900">{{ $value }}</p>
        @if ($trend)
            <span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium {{ $trendUp ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700' }}">
                {{ $trend }}
            </span>
        @endif
    </div>
</div>
