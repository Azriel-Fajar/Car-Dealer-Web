<?php

namespace App\Services\Ai;

use RuntimeException;

/** OpenAI is unreachable, misconfigured or returned an error. */
class AdvisorUnavailableException extends RuntimeException {}
