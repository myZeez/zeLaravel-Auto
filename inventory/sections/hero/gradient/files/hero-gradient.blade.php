@props([
    'title' => 'Crafted with Precision',
    'subtitle' => 'Showcase projects, work, and achievements with clarity.',
])

<section class="bg-gradient-to-b from-slate-50 to-white py-20 sm:py-28">
    <div class="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <h1 class="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{{ $title }}</h1>
        <p class="mx-auto mt-5 max-w-2xl text-lg text-slate-600">{{ $subtitle }}</p>
    </div>
</section>
