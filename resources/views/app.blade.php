<!DOCTYPE html>
@php
    $component = $page['component'] ?? '';
    $publicSurface = \Illuminate\Support\Str::startsWith($component, ['public/', 'auth/', 'account/'])
        || (\Illuminate\Support\Str::startsWith($component, 'settings/') && auth()->user()?->isStaff() !== true);
@endphp
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'light') == 'dark', 'surface-public' => $publicSurface])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "light" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();

            {{-- Home preloader plays once per browser session; hide it before first paint on repeat visits --}}
            try {
                if (sessionStorage.getItem('pm-preloaded')) {
                    document.documentElement.classList.add('pm-preloaded');
                }
            } catch (e) {}
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }

            html.surface-public {
                background-color: oklch(0.145 0.004 50);
                color-scheme: dark !important;
            }
        </style>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
