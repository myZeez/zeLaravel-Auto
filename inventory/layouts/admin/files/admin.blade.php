@props(['title' => 'Dashboard'])

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} — {{ config('app.name', 'zeLaravel') }}</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-slate-50 text-slate-900 antialiased" x-data="{ sidebarOpen: false }">
    <div class="flex min-h-screen">
        <!-- Sidebar -->
        <aside
            :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
            class="fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white transition-transform lg:static lg:inset-auto"
        >
            <div class="flex h-16 items-center justify-between border-b border-slate-100 px-6">
                <span class="text-base font-semibold tracking-tight text-slate-900">
                    {{ config('app.name', 'zeLaravel') }}
                </span>
                <button type="button" @click="sidebarOpen = false" class="text-slate-400 lg:hidden">&times;</button>
            </div>

            <nav class="space-y-1 p-4 text-sm font-medium">
                @isset($sidebar)
                    {{ $sidebar }}
                @else
                    <a href="/admin" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100">Overview</a>
                    <a href="/admin/users" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100">Users</a>
                    <a href="/admin/articles" class="block rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100">Articles</a>
                @endisset
            </nav>
        </aside>

        <!-- Main content -->
        <div class="flex flex-1 flex-col min-w-0">
            <header class="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
                <div class="flex items-center gap-3">
                    <button type="button" @click="sidebarOpen = true" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 lg:hidden">Menu</button>
                    <h1 class="text-base font-semibold text-slate-900">{{ $title }}</h1>
                </div>
                <div class="flex items-center gap-3 text-sm text-slate-600">
                    @auth
                        <span>{{ auth()->user()->name }}</span>
                    @endauth
                </div>
            </header>

            <main class="flex-1 p-6">
                {{ $slot }}
            </main>
        </div>
    </div>
</body>
</html>
