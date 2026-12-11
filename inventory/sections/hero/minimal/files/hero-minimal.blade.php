@props([
    'title' => 'Build Laravel Applications Faster',
    'subtitle' => 'Reusable components, clean architecture, and modular workflows.',
    'ctaText' => 'Get Started',
    'ctaHref' => '#',
])

<section class="bg-white py-20 sm:py-28">
    <div class="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <h1 class="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            {{ $title }}
        </h1>
        <p class="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
            {{ $subtitle }}
        </p>
        <div class="mt-8 flex items-center justify-center gap-3">
            <a href="{{ $ctaHref }}" class="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700">
                {{ $ctaText }}
            </a>
        </div>
    </div>
</section>
