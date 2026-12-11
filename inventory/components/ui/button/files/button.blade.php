@props([
    'variant' => 'primary',
    'size' => 'md',
    'type' => 'button',
    'disabled' => false,
])

@php
$base = 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

$variants = [
    'primary' => 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 shadow-xs',
    'secondary' => 'bg-slate-800 text-white hover:bg-slate-900 focus:ring-slate-500',
    'outline' => 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus:ring-slate-400',
    'danger' => 'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500',
    'ghost' => 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:ring-slate-400',
];

$sizes = [
    'sm' => 'px-3 py-1.5 text-xs',
    'md' => 'px-4 py-2 text-sm',
    'lg' => 'px-5 py-2.5 text-base',
];

$classes = $base . ' ' . ($variants[$variant] ?? $variants['primary']) . ' ' . ($sizes[$size] ?? $sizes['md']);
@endphp

<button type="{{ $type }}" @disabled($disabled) {{ $attributes->merge(['class' => $classes]) }}>
    {{ $slot }}
</button>
