<?php

namespace App\Http\Controllers\Public;

use App\Enums\InquiryService;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\InquiryRequest;
use App\Models\Car;
use App\Models\Inquiry;
use App\Models\Showroom;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContactController extends Controller
{
    public function show(Request $request): Response
    {
        $service = $request->query('service');
        $slug = $request->query('car');

        $car = is_string($slug)
            ? Car::visible()->with('brand')->where('slug', $slug)->first()
            : null;

        return Inertia::render('public/contact', [
            'showrooms' => Showroom::orderBy('id')->get()->map(fn (Showroom $showroom) => [
                'id' => $showroom->id,
                'name' => $showroom->name,
                'city' => $showroom->city,
                'address' => $showroom->address,
                'phone' => $showroom->phone,
                'lat' => (float) $showroom->lat,
                'lng' => (float) $showroom->lng,
            ])->all(),
            'services' => InquiryService::options(),
            'prefill' => [
                'service' => is_string($service) ? InquiryService::tryFrom($service)?->value : null,
                'car' => $car ? ['slug' => $car->slug, 'name' => $car->brand->name.' '.$car->name] : null,
            ],
        ]);
    }

    public function store(InquiryRequest $request): RedirectResponse
    {
        // Honeypot: bots fill the hidden field; answer like success, store nothing.
        if (blank($request->input('website'))) {
            Inquiry::create($request->safe()->only(['name', 'email', 'phone', 'service', 'message']));
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pesan terkirim. Tim kami akan segera menghubungi Anda.',
        ]);

        return back();
    }
}
