-- =============================================================================
-- EquiMeal V3 Migration: Users, Authentication Tokens, Profiles, and Audit Logs
-- Tables: users, refresh_tokens, user_security_tokens, user_profiles,
--         donor_profiles, ngo_profiles, audit_logs
--
-- Cross-table business rules enforced by application services:
-- 1. donor_profiles rows may only belong to users with role = 'DONOR'.
-- 2. ngo_profiles rows may only belong to users with role = 'NGO'.
-- 3. verified_by in donor_profiles and ngo_profiles must reference an ADMIN user.
-- 4. ADMIN accounts are provisioned securely out-of-band, never via public signup.
-- =============================================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'PENDING_VERIFICATION',
    email_verified BOOLEAN NOT NULL DEFAULT false,
    preferred_locale VARCHAR(5) NOT NULL DEFAULT 'en',
    last_login_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_role
        CHECK (role IN ('DONOR', 'BENEFICIARY', 'NGO', 'VOLUNTEER', 'ADMIN')),
    CONSTRAINT chk_users_status
        CHECK (status IN ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
    CONSTRAINT chk_users_preferred_locale
        CHECK (preferred_locale IN ('en', 'si', 'ta')),
    CONSTRAINT chk_users_timestamps
        CHECK (updated_at >= created_at)
);

CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));
CREATE INDEX idx_users_role_status ON users (role, status);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    token_family_id UUID NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    replaced_by_token_id UUID REFERENCES refresh_tokens (id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT chk_refresh_tokens_expiry CHECK (expires_at > created_at),
    CONSTRAINT chk_refresh_tokens_revoked CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (token_family_id);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens (expires_at);

CREATE TABLE user_security_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    token_type VARCHAR(30) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_security_tokens_hash UNIQUE (token_hash),
    CONSTRAINT chk_user_security_tokens_type
        CHECK (token_type IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET')),
    CONSTRAINT chk_user_security_tokens_expiry CHECK (expires_at > created_at),
    CONSTRAINT chk_user_security_tokens_used CHECK (used_at IS NULL OR used_at >= created_at)
);

CREATE INDEX idx_user_security_tokens_user_type ON user_security_tokens (user_id, token_type);
CREATE INDEX idx_user_security_tokens_expires ON user_security_tokens (expires_at);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    district_id SMALLINT NOT NULL REFERENCES districts (id) ON DELETE RESTRICT,
    address_line VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_user_profiles_timestamps CHECK (updated_at >= created_at)
);

CREATE INDEX idx_user_profiles_district ON user_profiles (district_id);

CREATE TABLE donor_profiles (
    user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
    donor_type VARCHAR(30) NOT NULL,
    organization_name VARCHAR(180),
    business_reg_no VARCHAR(80),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'UNVERIFIED',
    verified_by UUID REFERENCES users (id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    rejection_reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_donor_profiles_type
        CHECK (donor_type IN ('INDIVIDUAL', 'HOTEL', 'RESTAURANT', 'SUPERMARKET', 'FARM', 'CATERER', 'BUSINESS')),
    CONSTRAINT chk_donor_profiles_verification_status
        CHECK (verification_status IN ('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED')),
    CONSTRAINT chk_donor_verification_consistency CHECK (
        (verification_status = 'VERIFIED' AND verified_at IS NOT NULL)
        OR (verification_status IN ('UNVERIFIED', 'PENDING') AND verified_at IS NULL AND verified_by IS NULL)
        OR (verification_status = 'REJECTED')
    ),
    CONSTRAINT chk_donor_profiles_timestamps CHECK (updated_at >= created_at)
);

CREATE INDEX idx_donor_profiles_verification ON donor_profiles (verification_status);

CREATE TABLE ngo_profiles (
    user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
    organization_name VARCHAR(180) NOT NULL,
    registration_number VARCHAR(80) NOT NULL,
    ngo_type VARCHAR(50) NOT NULL,
    capacity_servings INTEGER,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    verified_by UUID REFERENCES users (id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    rejection_reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ngo_profiles_reg_no UNIQUE (registration_number),
    CONSTRAINT chk_ngo_profiles_capacity
        CHECK (capacity_servings IS NULL OR capacity_servings > 0),
    CONSTRAINT chk_ngo_profiles_verification_status
        CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    CONSTRAINT chk_ngo_verification_consistency CHECK (
        (verification_status = 'VERIFIED' AND verified_at IS NOT NULL)
        OR (verification_status = 'PENDING' AND verified_at IS NULL AND verified_by IS NULL)
        OR (verification_status = 'REJECTED')
    ),
    CONSTRAINT chk_ngo_profiles_timestamps CHECK (updated_at >= created_at)
);

CREATE INDEX idx_ngo_profiles_verification ON ngo_profiles (verification_status);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users (id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id UUID,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_id, created_at DESC);
