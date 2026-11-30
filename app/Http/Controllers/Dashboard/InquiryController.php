<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\InquiryStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\InquiryReplyRequest;
use App\Models\Inquiry;
use App\Models\User;
use App\Notifications\InquiryReplied;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class InquiryController extends Controller
{
    public function index(Request $request): Response
    {
        $q = $request->string('q')->trim()->toString();
        $status = InquiryStatus::tryFrom($request->string('status')->toString());

        $items = Inquiry::query()
            ->with('handler')
            ->when($q !== '', fn ($query) => $query->where(fn ($match) => $match
                ->where('name', 'like', "%{$q}%")
                ->orWhere('email', 'like', "%{$q}%")
                ->orWhere('message', 'like', "%{$q}%")))
            ->when($status, fn ($query) => $query->where('status', $status))
            ->latest('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Inquiry $inquiry) => [
                'id' => $inquiry->id,
                'name' => $inquiry->name,
                'email' => $inquiry->email,
                'phone' => $inquiry->phone,
                'service' => $inquiry->service->label(),
                'message' => $inquiry->message,
                'status' => ['value' => $inquiry->status->value, 'label' => $inquiry->status->label()],
                'handled_by' => $inquiry->handler?->name,
                'created_at' => $inquiry->created_at?->toIso8601String(),
            ]);

        return Inertia::render('dashboard/inquiries/index', [
            'items' => $items,
            'filters' => ['q' => $q === '' ? null : $q, 'status' => $status?->value],
            'statuses' => InquiryStatus::options(),
        ]);
    }

    public function reply(InquiryReplyRequest $request, Inquiry $inquiry): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();

        Notification::route('mail', $inquiry->email)
            ->notify(new InquiryReplied($inquiry, $request->string('message')->trim()->toString(), $staff->name));

        $inquiry->status = InquiryStatus::Replied;
        $inquiry->handled_by = $staff->id;
        $inquiry->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Balasan terkirim ke {$inquiry->email}."]);

        return back(fallback: route('dashboard.inquiries.index'));
    }

    public function destroy(Inquiry $inquiry): RedirectResponse
    {
        $inquiry->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pesan dihapus.']);

        return back(fallback: route('dashboard.inquiries.index'));
    }
}
