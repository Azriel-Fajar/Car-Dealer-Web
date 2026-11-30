<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentProofController extends Controller
{
    /**
     * Stream a transfer proof from the private disk; only the order owner or staff may see it.
     */
    public function __invoke(Payment $payment): StreamedResponse
    {
        Gate::authorize('viewProof', $payment);

        $disk = Storage::disk('local');
        abort_if($payment->proof_path === null || ! $disk->exists($payment->proof_path), 404);

        return $disk->response($payment->proof_path, null, ['X-Content-Type-Options' => 'nosniff']);
    }
}
