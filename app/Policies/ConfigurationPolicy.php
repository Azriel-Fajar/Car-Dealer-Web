<?php

namespace App\Policies;

use App\Models\Configuration;
use App\Models\User;

class ConfigurationPolicy
{
    /**
     * The owner may check out; an unowned (guest) configuration may be claimed by the caller.
     */
    public function checkout(User $user, Configuration $configuration): bool
    {
        return $configuration->user_id === null || $configuration->user_id === $user->id;
    }
}
