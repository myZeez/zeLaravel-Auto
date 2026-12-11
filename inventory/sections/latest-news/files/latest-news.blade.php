@props([
    'heading' => 'Latest News',
    'items' => [],
])

<section id="news" class="border-t border-slate-100 bg-slate-50 py-16 sm:py-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="flex items-center justify-between">
            <h2 class="text-2xl font-semibold tracking-tight text-slate-900">{{ $heading }}</h2>
        </div>

        <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @forelse ($items as $article)
                <article class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div>
                        <p class="text-xs font-medium text-slate-400">
                            {{ optional($article->created_at)->format('M d, Y') }}
                        </p>
                        <h3 class="mt-2 text-base font-semibold text-slate-900">
                            {{ $article->title }}
                        </h3>
                        <p class="mt-2 line-clamp-3 text-sm text-slate-600">
                            {{ \Illuminate\Support\Str::limit(strip_tags($article->content ?? ''), 120) }}
                        </p>
                    </div>
                </article>
            @empty
                <div class="col-span-full rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No published articles yet.
                </div>
            @endforelse
        </div>
    </div>
</section>
