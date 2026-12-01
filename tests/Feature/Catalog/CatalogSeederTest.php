<?php

namespace Tests\Feature\Catalog;

use App\Enums\CarStatus;
use App\Enums\OptionGroup;
use App\Models\Brand;
use App\Models\Car;
use App\Models\CarImage;
use App\Models\CarOption;
use App\Models\Category;
use App\Models\Showroom;
use App\Support\Media;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CatalogSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeds_expected_catalog(): void
    {
        $this->seed(CatalogSeeder::class);

        $this->assertSame(6, Category::count());
        $this->assertSame(7, Brand::count());
        $this->assertSame(3, Showroom::count());
        $this->assertSame(10, Car::count());
        $this->assertSame(9, Car::where('status', CarStatus::Published)->count());
        $this->assertGreaterThanOrEqual(3, Car::where('is_featured', true)->count());

        foreach (Car::with(['colors', 'options'])->get() as $car) {
            $this->assertGreaterThanOrEqual(2, $car->colors->count(), $car->slug);
            $this->assertLessThanOrEqual(4, $car->colors->count(), $car->slug);
            $this->assertGreaterThanOrEqual(2, count($car->hotspots), $car->slug);
            $this->assertLessThanOrEqual(3, count($car->hotspots), $car->slug);
            foreach (OptionGroup::cases() as $group) {
                $this->assertTrue($car->options->contains('group', $group), "{$car->slug} {$group->value}");
            }
        }

        $this->assertTrue(Car::where('slug', 'toyota-fortuner-2024')->exists());
    }

    public function test_seeder_is_idempotent(): void
    {
        $this->seed(CatalogSeeder::class);
        $this->seed(CatalogSeeder::class);

        $this->assertSame(10, Car::count());
        $this->assertSame(7, Brand::count());
        $this->assertSame(6, Category::count());
        $this->assertSame(3, Showroom::count());
        $this->assertSame(10 * 6, CarOption::count());
        $this->assertSame(32, CarImage::count());
    }

    public function test_seeds_bundled_studio_images_and_color_variants(): void
    {
        Storage::fake('public');

        $this->seed(CatalogSeeder::class);

        $cars = Car::with(['cover', 'images', 'colors'])->get();

        $this->assertCount(10, $cars);

        foreach ($cars as $car) {
            $this->assertNotNull($car->cover, $car->slug);
            $this->assertCount($car->colors->count(), $car->images, $car->slug);
            $this->assertTrue(Media::disk()->exists($car->cover->path), $car->cover->path);

            foreach ($car->colors as $color) {
                $this->assertNotNull($color->image_path, "{$car->slug}: {$color->name}");
                $this->assertTrue(Media::disk()->exists($color->image_path), $color->image_path);
            }
        }
    }
}
