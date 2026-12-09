package com.equimeal.common.enums;

/**
 * Account lifecycle statuses supporting non-destructive deactivation and suspension.
 */
public enum AccountStatus {
    PENDING_VERIFICATION,
    ACTIVE,
    SUSPENDED,
    DEACTIVATED
}
