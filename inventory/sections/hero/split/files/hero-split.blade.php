@props([
    'title' => 'Modern Digital Solutions',
    'subtitle' => 'Delivering reliable platforms built on Laravel.',
    'ctaText' => 'Learn More',
    'ctaHref' => '#features',
])

<section class="bg-slate-50 py-16 sm:py-24">
    <div class="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <div>
            <h1 class="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{{ $title }}</h1>
            <p class="mt-5 text-base leading-relaxed text-slate-600">{{ $subtitle }}</p>
            <div class="mt-8 flex items-center gap-3">
                <a href="{{ $ctaHref }}" class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700">{{ $ctaText }}</a>
            </div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
            <div class="aspect-video rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-400">
                Visual Preview Area
            </div>
        </div>
    </div>
</section>
