<x-layout.auth title="Sign in to your account">
    <form method="POST" action="{{ route('auth.login.submit') }}" class="space-y-4">
        @csrf

        <x-ui.input name="email" type="email" label="Email address" placeholder="you@example.com" required />
        <x-ui.input name="password" type="password" label="Password" placeholder="••••••••" required />

        <div class="flex items-center justify-between text-sm">
            <label class="inline-flex items-center gap-2 text-slate-600">
                <input type="checkbox" name="remember" class="rounded border-slate-300 text-blue-600">
                Remember me
            </label>
            <a href="{{ route('auth.register') }}" class="font-medium text-blue-600 hover:text-blue-700">Create account</a>
        </div>

        <x-ui.button type="submit" class="w-full">Sign in</x-ui.button>
    </form>
</x-layout.auth>
