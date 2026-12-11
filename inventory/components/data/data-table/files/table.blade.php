@props([
    'headers' => [],
])

<div {{ $attributes->merge(['class' => 'overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs']) }}>
    <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
        @if (count($headers) > 0)
            <thead class="bg-slate-50">
                <tr>
                    @foreach ($headers as $header)
                        <th class="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            {{ $header }}
                        </th>
                    @endforeach
                </tr>
            </thead>
        @elseif (isset($head))
            <thead class="bg-slate-50">
                {{ $head }}
            </thead>
        @endif

        <tbody class="divide-y divide-slate-100 text-slate-700">
            {{ $slot }}
        </tbody>
    </table>
</div>
