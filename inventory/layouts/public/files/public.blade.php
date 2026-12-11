@props(['title' => 'Welcome'])

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} — {{ config('app.name', 'zeLaravel') }}</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="flex min-h-screen flex-col bg-white text-slate-900 antialiased">
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <a href="/" class="text-base font-semibold tracking-tight text-slate-900">
                {{ config('app.name', 'zeLaravel') }}
            </a>
            <nav class="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
                <a href="/" class="hover:text-slate-900">Home</a>
                <a href="#features" class="hover:text-slate-900">Features</a>
                <a href="#news" class="hover:text-slate-900">News</a>
                <a href="#contact" class="hover:text-slate-900">Contact</a>
            </nav>
            <div class="flex items-center gap-3">
                @auth
                    <a href="/admin" class="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700">Dashboard</a>
                @else
                    <a href="/login" class="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Sign in</a>
                @endauth
            </div>
        </div>
    </header>

    <main class="flex-1">
        {{ $slot }}
    </main>

    <footer class="border-t border-slate-200 bg-slate-50">
        <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
            <p>&copy; {{ date('Y') }} {{ config('app.name', 'zeLaravel') }}. All rights reserved.</p>
            <p>Built with zeLaravel CLI</p>
        </div>
    </footer>
</body>
</html>
