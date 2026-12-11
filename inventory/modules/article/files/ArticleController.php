<?php

namespace App\Http\Controllers;

use App\DataProviders\ArticleDataProvider;
use App\Http\Requests\ArticleRequest;
use App\Models\Article;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Illuminate\View\View;

class ArticleController extends Controller
{
    public function index(ArticleDataProvider $provider): View
    {
        $articles = $provider->paginate(10);
        return view('articles.index', compact('articles'));
    }

    public function create(): View
    {
        return view('articles.create');
    }

    public function store(ArticleRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $data['user_id'] = auth()->id();
        $data['slug'] = Str::slug($data['title']) . '-' . Str::lower(Str::random(5));

        Article::create($data);

        return redirect()->route('admin.articles.index')
            ->with('status', 'Article created successfully.');
    }

    public function destroy(Article $article): RedirectResponse
    {
        $article->delete();
        return redirect()->route('admin.articles.index')
            ->with('status', 'Article deleted successfully.');
    }
}
