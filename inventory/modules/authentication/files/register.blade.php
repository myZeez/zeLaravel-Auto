<x-layout.auth title="Create an account">
    <form method="POST" action="{{ route('auth.register.submit') }}" class="space-y-4">
        @csrf

        <x-ui.input name="name" label="Full name" placeholder="Jane Doe" required />
        <x-ui.input name="email" type="email" label="Email address" placeholder="you@example.com" required />
        <x-ui.input name="password" type="password" label="Password" placeholder="Minimum 8 characters" required />
        <x-ui.input name="password_confirmation" type="password" label="Confirm password" required />

        <x-ui.button type="submit" class="w-full">Create account</x-ui.button>

        <p class="text-center text-sm text-slate-600">
            Already have an account?
            <a href="{{ route('auth.login') }}" class="font-medium text-blue-600 hover:text-blue-700">Sign in</a>
        </p>
    </form>
</x-layout.auth>
