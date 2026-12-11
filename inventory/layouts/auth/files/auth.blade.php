@props(['title' => 'Authentication'])

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }} — {{ config('app.name', 'zeLaravel') }}</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 antialiased">
    <div class="w-full max-w-md space-y-6">
        <div class="text-center">
            <a href="/" class="text-xl font-semibold tracking-tight text-slate-900">
                {{ config('app.name', 'zeLaravel') }}
            </a>
            <h1 class="mt-2 text-lg font-medium text-slate-600">{{ $title }}</h1>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
            {{ $slot }}
        </div>
    </div>
</body>
</html>
