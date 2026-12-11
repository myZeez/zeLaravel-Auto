<?php

namespace App\Http\Controllers\Admin;

use App\DataProviders\DashboardDataProvider;
use App\Http\Controllers\Controller;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(DashboardDataProvider $provider): View
    {
        $summary = $provider->getSummary();
        return view('admin.dashboard', compact('summary'));
    }
}
