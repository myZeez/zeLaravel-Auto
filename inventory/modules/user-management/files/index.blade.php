<x-layout.admin title="Users">
    <div class="mb-6">
        <h2 class="text-xl font-semibold text-slate-900">User Management</h2>
        <p class="text-sm text-slate-500">View and manage registered application users.</p>
    </div>

    <x-ui.table :headers="['Name', 'Email', 'Joined', 'Actions']">
        @forelse ($users as $user)
            <tr class="hover:bg-slate-50">
                <td class="px-4 py-3 font-medium text-slate-900">{{ $user->name }}</td>
                <td class="px-4 py-3 text-slate-600">{{ $user->email }}</td>
                <td class="px-4 py-3 text-slate-500">{{ optional($user->created_at)->format('M d, Y') }}</td>
                <td class="px-4 py-3">
                    <form method="POST" action="{{ route('admin.users.destroy', $user) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="text-sm text-rose-600 hover:text-rose-800">Delete</button>
                    </form>
                </td>
            </tr>
        @empty
            <tr>
                <td colspan="4" class="px-4 py-8 text-center text-slate-500">No users found.</td>
            </tr>
        @endforelse
    </x-ui.table>
</x-layout.admin>
