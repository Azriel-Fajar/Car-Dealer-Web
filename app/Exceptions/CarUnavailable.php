<?php

namespace App\Exceptions;

use RuntimeException;

class CarUnavailable extends RuntimeException
{
    public const MESSAGE = 'Mobil ini sudah tidak tersedia.';

    public function __construct()
    {
        parent::__construct(self::MESSAGE);
    }
}
