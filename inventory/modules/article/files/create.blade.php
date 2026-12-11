<x-layout.admin title="Create Article">
    <div class="mx-auto max-w-2xl">
        <form method="POST" action="{{ route('admin.articles.store') }}" class="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            @csrf

            <x-ui.input name="title" label="Title" placeholder="Article title" required />

            <div class="space-y-1.5">
                <label for="content" class="block text-sm font-medium text-slate-700">Content</label>
                <textarea id="content" name="content" rows="6" class="block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none">{{ old('content') }}</textarea>
            </div>

            <div class="space-y-1.5">
                <label for="status" class="block text-sm font-medium text-slate-700">Status</label>
                <select id="status" name="status" class="block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm">
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                </select>
            </div>

            <div class="flex justify-end gap-3">
                <a href="{{ route('admin.articles.index') }}">
                    <x-ui.button variant="outline">Cancel</x-ui.button>
                </a>
                <x-ui.button type="submit">Publish Article</x-ui.button>
            </div>
        </form>
    </div>
</x-layout.admin>
