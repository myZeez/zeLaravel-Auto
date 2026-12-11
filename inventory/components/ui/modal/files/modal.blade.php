@props([
    'name',
    'title' => null,
    'maxWidth' => 'lg',
])

@php
$widths = [
    'sm' => 'max-w-sm',
    'md' => 'max-w-md',
    'lg' => 'max-w-lg',
    'xl' => 'max-w-xl',
    '2xl' => 'max-w-2xl',
];
@endphp

<div
    x-data="{ open: false }"
    x-on:open-modal.window="if ($event.detail === '{{ $name }}') open = true"
    x-on:close-modal.window="if ($event.detail === '{{ $name }}') open = false"
    x-on:keydown.escape.window="open = false"
    x-show="open"
    x-cloak
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
>
    <div x-show="open" x-transition.opacity @click="open = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>

    <div
        x-show="open"
        x-transition
        class="relative z-10 w-full {{ $widths[$maxWidth] ?? $widths['lg'] }} rounded-xl border border-slate-200 bg-white shadow-lg"
    >
        @if ($title)
            <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h3 class="text-base font-semibold text-slate-900">{{ $title }}</h3>
                <button type="button" @click="open = false" class="text-slate-400 hover:text-slate-600">&times;</button>
            </div>
        @endif

        <div class="p-6 text-sm text-slate-600">
            {{ $slot }}
        </div>

        @isset($footer)
            <div class="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3 rounded-b-xl">
                {{ $footer }}
            </div>
        @endisset
    </div>
</div>
