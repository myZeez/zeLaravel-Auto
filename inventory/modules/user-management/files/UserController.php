<?php

namespace App\Http\Controllers\Admin;

use App\DataProviders\UserDataProvider;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\View\View;

class UserController extends Controller
{
    public function index(UserDataProvider $provider): View
    {
        $users = $provider->paginate(15);
        return view('admin.users.index', compact('users'));
    }

    public function destroy(User $user): RedirectResponse
    {
        $user->delete();
        return redirect()->route('admin.users.index')
            ->with('status', 'User removed.');
    }
}
