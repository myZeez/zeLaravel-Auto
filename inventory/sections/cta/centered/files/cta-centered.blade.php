@props([
    'title' => 'Ready to Get Started?',
    'description' => 'Launch your next Laravel application with a clean foundation.',
    'buttonText' => 'Contact Us',
    'buttonHref' => '#contact',
])

<section id="contact" class="border-t border-slate-100 bg-white py-16 sm:py-20">
    <div class="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <div class="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 sm:px-12">
            <h2 class="text-2xl font-semibold tracking-tight text-slate-900">{{ $title }}</h2>
            <p class="mx-auto mt-3 max-w-xl text-sm text-slate-600">{{ $description }}</p>
            <div class="mt-6">
                <a href="{{ $buttonHref }}" class="inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700">
                    {{ $buttonText }}
                </a>
            </div>
        </div>
    </div>
</section>
