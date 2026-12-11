<x-layout.admin title="Articles">
    <div class="mb-6 flex items-center justify-between">
        <div>
            <h2 class="text-xl font-semibold text-slate-900">Articles</h2>
            <p class="text-sm text-slate-500">Manage published and draft articles.</p>
        </div>
        <a href="{{ route('admin.articles.create') }}">
            <x-ui.button>New Article</x-ui.button>
        </a>
    </div>

    <x-ui.table :headers="['Title', 'Status', 'Created', 'Actions']">
        @forelse ($articles as $article)
            <tr class="hover:bg-slate-50">
                <td class="px-4 py-3 font-medium text-slate-900">{{ $article->title }}</td>
                <td class="px-4 py-3">
                    <x-ui.badge :variant="$article->status === 'published' ? 'success' : 'default'">
                        {{ ucfirst($article->status) }}
                    </x-ui.badge>
                </td>
                <td class="px-4 py-3 text-slate-500">{{ optional($article->created_at)->format('M d, Y') }}</td>
                <td class="px-4 py-3">
                    <form method="POST" action="{{ route('admin.articles.destroy', $article) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="text-sm text-rose-600 hover:text-rose-800">Delete</button>
                    </form>
                </td>
            </tr>
        @empty
            <tr>
                <td colspan="4" class="px-4 py-8 text-center text-slate-500">No articles found.</td>
            </tr>
        @endforelse
    </x-ui.table>
</x-layout.admin>
