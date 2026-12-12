-- EquiMeal Phase 06.2: Minimal Volunteer Profile Foundation
-- Preserves V1-V3 intact and introduces approval tracking for VOLUNTEER accounts.

CREATE TABLE volunteer_profiles (
    user_id             UUID         PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
    verification_status VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    verified_by         UUID         NULL REFERENCES users(id) ON DELETE SET NULL,
    verified_at         TIMESTAMPTZ  NULL,
    rejection_reason    VARCHAR(500) NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_volunteer_profiles_verification_status
        CHECK (verification_status IN ('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED'))
);

CREATE INDEX idx_volunteer_profiles_verification_status
    ON volunteer_profiles (verification_status);
