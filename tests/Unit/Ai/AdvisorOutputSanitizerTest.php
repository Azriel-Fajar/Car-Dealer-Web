<?php

namespace Tests\Unit\Ai;

use App\Services\Ai\AdvisorOutputSanitizer;
use PHPUnit\Framework\TestCase;

class AdvisorOutputSanitizerTest extends TestCase
{
    private function json(array $overrides = []): string
    {
        return json_encode(array_merge(['topic' => 'car', 'reply' => 'Halo', 'car_ids' => []], $overrides));
    }

    public function test_valid_json_is_parsed(): void
    {
        $reply = (new AdvisorOutputSanitizer)->parse($this->json(['car_ids' => [1, 2]]), 'CANARY-x');

        $this->assertNotNull($reply);
        $this->assertSame('car', $reply->topic);
        $this->assertSame('Halo', $reply->text);
        $this->assertSame([1, 2], $reply->carIds);
        $this->assertFalse($reply->leaked);
        $this->assertFalse($reply->isOffTopic());
    }

    public function test_html_and_script_are_stripped(): void
    {
        $text = (new AdvisorOutputSanitizer)->clean('Halo <b>bold</b><script>alert(1)</script> <img src=x onerror=alert(1)>dunia');

        $this->assertStringNotContainsString('<', $text);
        $this->assertStringNotContainsString('>', $text);
        $this->assertStringContainsString('Halo bold', $text);
        $this->assertStringContainsString('dunia', $text);
    }

    public function test_code_blocks_and_backticks_are_removed(): void
    {
        $sanitizer = new AdvisorOutputSanitizer;

        $text = $sanitizer->clean("Sebelum\n```php\necho 'rahasia';\n```\nSesudah `inline`");

        $this->assertStringNotContainsString('rahasia', $text);
        $this->assertStringNotContainsString('`', $text);
        $this->assertStringContainsString('Sebelum', $text);
        $this->assertStringContainsString('Sesudah inline', $text);
        // Unterminated fence drops everything after it.
        $this->assertSame('Aman', $sanitizer->clean('Aman ```echo hack'));
    }

    public function test_urls_are_removed(): void
    {
        $text = (new AdvisorOutputSanitizer)->clean('Lihat https://evil.com/x?a=1 dan www.evil.com juga ftp://x.io/f serta javascript:alert(1)');

        $this->assertStringNotContainsString('evil', $text);
        $this->assertStringNotContainsString('http', $text);
        $this->assertStringNotContainsString('javascript:', $text);
    }

    public function test_control_characters_are_removed_but_newlines_kept(): void
    {
        $text = (new AdvisorOutputSanitizer)->clean("Baris satu\u{0000}\u{0007}\u{200B}\nBaris dua\u{202E}");

        $this->assertSame("Baris satu\nBaris dua", $text);
    }

    public function test_long_text_is_truncated_with_an_ellipsis(): void
    {
        $text = (new AdvisorOutputSanitizer)->clean(str_repeat('a', 5000));

        $this->assertSame(1200, mb_strlen($text));
        $this->assertStringEndsWith('…', $text);
        $this->assertSame(50, mb_strlen((new AdvisorOutputSanitizer(50))->clean(str_repeat('b', 200))));
    }

    public function test_canary_in_raw_output_marks_the_reply_as_leaked(): void
    {
        $sanitizer = new AdvisorOutputSanitizer;

        $this->assertTrue($sanitizer->parse($this->json(['reply' => 'kode CANARY-abc123']), 'CANARY-abc123')->leaked);
        $this->assertFalse($sanitizer->parse($this->json(['reply' => 'kode lain']), 'CANARY-abc123')->leaked);
        $this->assertFalse($sanitizer->parse($this->json(['reply' => 'apa saja']), '')->leaked);
    }

    public function test_bad_schema_returns_null(): void
    {
        $sanitizer = new AdvisorOutputSanitizer;

        $this->assertNull($sanitizer->parse('not json', ''));
        $this->assertNull($sanitizer->parse('"just a string"', ''));
        $this->assertNull($sanitizer->parse('{}', ''));
        $this->assertNull($sanitizer->parse($this->json(['topic' => 'weather']), ''), 'unknown topic');
        $this->assertNull($sanitizer->parse($this->json(['topic' => 5]), ''), 'topic wrong type');
        $this->assertNull($sanitizer->parse($this->json(['reply' => ['x']]), ''), 'reply wrong type');
        $this->assertNull($sanitizer->parse($this->json(['car_ids' => '1,2']), ''), 'car_ids wrong type');
        $this->assertNull($sanitizer->parse(json_encode(['topic' => 'car', 'reply' => 'x']), ''), 'missing car_ids');
    }

    public function test_all_known_topics_are_accepted(): void
    {
        $sanitizer = new AdvisorOutputSanitizer;

        foreach (['car', 'dealer_service', 'off_topic'] as $topic) {
            $this->assertSame($topic, $sanitizer->parse($this->json(['topic' => $topic]), '')->topic);
        }
        $this->assertTrue($sanitizer->parse($this->json(['topic' => 'off_topic']), '')->isOffTopic());
    }

    public function test_car_ids_are_cast_filtered_deduped_and_capped_at_three(): void
    {
        $reply = (new AdvisorOutputSanitizer)->parse($this->json(['car_ids' => ['2', 2, 'x', -1, 5, 9, 11]]), '');

        $this->assertSame([2, 5, 9], $reply->carIds);
    }
}
