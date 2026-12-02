<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\SalesStats;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportExportController extends Controller
{
    public function __invoke(Request $request, SalesStats $stats): StreamedResponse
    {
        $year = $stats->resolveYear($request->integer('year', (int) now()->year));
        $from = CarbonImmutable::create($year, 1, 1)->startOfDay();
        $to = $from->addYear();

        $monthly = $stats->monthly($from, 12);
        $topModels = $stats->topModels($from, $to, 10);

        return response()->streamDownload(function () use ($monthly, $topModels): void {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                return;
            }

            // UTF-8 BOM so Excel opens Indonesian text cleanly without garbled characters.
            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, ['Bulan', 'Pesanan', 'Unit Terjual', 'Nilai Penjualan (Rp)', 'Uang Masuk (Rp)']);

            foreach ($monthly as $row) {
                fputcsv($out, [
                    $this->safeCell($row['label']),
                    $row['orders'],
                    $row['sold'],
                    $row['sales_value'],
                    $row['revenue'],
                ]);
            }

            fputcsv($out, [
                'Total',
                array_sum(array_column($monthly, 'orders')),
                array_sum(array_column($monthly, 'sold')),
                array_sum(array_column($monthly, 'sales_value')),
                array_sum(array_column($monthly, 'revenue')),
            ]);

            fputcsv($out, []);
            fputcsv($out, ['Model Terlaris']);
            fputcsv($out, ['Peringkat', 'Model Mobil', 'Unit Terjual', 'Nilai Penjualan (Rp)']);

            foreach ($topModels as $index => $model) {
                fputcsv($out, [
                    $index + 1,
                    $this->safeCell($model['car_name']),
                    $model['sold'],
                    $model['sales_value'],
                ]);
            }

            fclose($out);
        }, "laporan-penjualan-{$year}.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function safeCell(string $value): string
    {
        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
