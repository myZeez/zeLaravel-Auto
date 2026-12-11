@props([
    'variant' => 'info',
    'title' => null,
    'dismissible' => false,
])

@php
$variants = [
    'info' => 'border-blue-200 bg-blue-50 text-blue-800',
    'success' => 'border-emerald-200 bg-emerald-50 text-emerald-800',
    'warning' => 'border-amber-200 bg-amber-50 text-amber-800',
    'danger' => 'border-rose-200 bg-rose-50 text-rose-800',
];
@endphp

<div
    x-data="{ open: true }"
    x-show="open"
    x-transition
    {{ $attributes->merge(['class' => 'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ' . ($variants[$variant] ?? $variants['info'])]) }}
>
    <div>
        @if ($title)
            <p class="font-semibold">{{ $title }}</p>
        @endif
        <div class="{{ $title ? 'mt-0.5' : '' }}">{{ $slot }}</div>
    </div>

    @if ($dismissible)
        <button type="button" @click="open = false" class="text-current/70 hover:text-current" aria-label="Dismiss">&times;</button>
    @endif
</div>
