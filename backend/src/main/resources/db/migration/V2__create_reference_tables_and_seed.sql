-- =============================================================================
-- EquiMeal V2 Migration: Core Reference Tables and Production-Safe Seed Data
-- Tables: districts, food_categories, allergens
-- =============================================================================

CREATE TABLE districts (
    id SMALLSERIAL PRIMARY KEY,
    code VARCHAR(10) NOT NULL,
    name_en VARCHAR(60) NOT NULL,
    name_si VARCHAR(100),
    name_ta VARCHAR(100),
    province VARCHAR(60) NOT NULL,
    centroid_lat NUMERIC(9, 6) NOT NULL,
    centroid_lng NUMERIC(9, 6) NOT NULL,
    CONSTRAINT uq_districts_code UNIQUE (code),
    CONSTRAINT uq_districts_name_en UNIQUE (name_en),
    CONSTRAINT chk_districts_lat CHECK (centroid_lat >= -90 AND centroid_lat <= 90),
    CONSTRAINT chk_districts_lng CHECK (centroid_lng >= -180 AND centroid_lng <= 180)
);

CREATE INDEX idx_districts_province ON districts (province);

CREATE TABLE food_categories (
    id SMALLSERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL,
    name_en VARCHAR(80) NOT NULL,
    default_storage_type VARCHAR(20) NOT NULL,
    is_perishable BOOLEAN NOT NULL DEFAULT true,
    active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT uq_food_categories_code UNIQUE (code),
    CONSTRAINT uq_food_categories_name_en UNIQUE (name_en),
    CONSTRAINT chk_food_categories_storage_type
        CHECK (default_storage_type IN ('AMBIENT', 'REFRIGERATED', 'FROZEN'))
);

CREATE INDEX idx_food_categories_active ON food_categories (active);

CREATE TABLE allergens (
    id SMALLSERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL,
    name_en VARCHAR(80) NOT NULL,
    CONSTRAINT uq_allergens_code UNIQUE (code),
    CONSTRAINT uq_allergens_name_en UNIQUE (name_en)
);

-- =============================================================================
-- Seed 25 Sri Lankan Districts (ISO 3166-2:LK codes and district-center coords)
-- Sources: ISO 3166-2:LK standard codes and documented district capital coordinates.
-- Note: name_si and name_ta are intentionally NULL until verified multilingual
--       catalogs are introduced (no fabricated translations).
-- =============================================================================
INSERT INTO districts (code, name_en, name_si, name_ta, province, centroid_lat, centroid_lng) VALUES
    ('LK-11', 'Colombo',      NULL, NULL, 'Western',       6.927100, 79.861200),
    ('LK-12', 'Gampaha',      NULL, NULL, 'Western',       7.084000, 79.993000),
    ('LK-13', 'Kalutara',     NULL, NULL, 'Western',       6.585400, 79.960700),
    ('LK-21', 'Kandy',        NULL, NULL, 'Central',       7.290600, 80.633700),
    ('LK-22', 'Matale',       NULL, NULL, 'Central',       7.467500, 80.623400),
    ('LK-23', 'Nuwara Eliya', NULL, NULL, 'Central',       6.949700, 80.789100),
    ('LK-31', 'Galle',        NULL, NULL, 'Southern',      6.053500, 80.221000),
    ('LK-32', 'Matara',       NULL, NULL, 'Southern',      5.954900, 80.555000),
    ('LK-33', 'Hambantota',   NULL, NULL, 'Southern',      6.124100, 81.118500),
    ('LK-41', 'Jaffna',       NULL, NULL, 'Northern',      9.661500, 80.025500),
    ('LK-42', 'Kilinochchi',  NULL, NULL, 'Northern',      9.396100, 80.398200),
    ('LK-43', 'Mannar',       NULL, NULL, 'Northern',      8.989400, 79.878400),
    ('LK-44', 'Vavuniya',     NULL, NULL, 'Northern',      8.751400, 80.497100),
    ('LK-45', 'Mullaitivu',   NULL, NULL, 'Northern',      9.274100, 80.814200),
    ('LK-51', 'Batticaloa',   NULL, NULL, 'Eastern',       7.727900, 81.694300),
    ('LK-52', 'Ampara',       NULL, NULL, 'Eastern',       7.297500, 81.675100),
    ('LK-53', 'Trincomalee',  NULL, NULL, 'Eastern',       8.587400, 81.215200),
    ('LK-61', 'Kurunegala',   NULL, NULL, 'North Western', 7.486300, 80.364700),
    ('LK-62', 'Puttalam',     NULL, NULL, 'North Western', 8.036200, 79.828300),
    ('LK-71', 'Anuradhapura', NULL, NULL, 'North Central', 8.311400, 80.403700),
    ('LK-72', 'Polonnaruwa',  NULL, NULL, 'North Central', 7.940300, 81.018800),
    ('LK-81', 'Badulla',      NULL, NULL, 'Uva',           6.993400, 81.055000),
    ('LK-82', 'Monaragala',   NULL, NULL, 'Uva',           6.872800, 81.350700),
    ('LK-91', 'Ratnapura',    NULL, NULL, 'Sabaragamuwa',  6.705600, 80.384700),
    ('LK-92', 'Kegalle',      NULL, NULL, 'Sabaragamuwa',  7.251300, 80.346400);

-- =============================================================================
-- Seed Initial Food Categories
-- Guidance note: default_storage_type is informational default guidance only;
-- it does not guarantee food safety, which donors must explicitly confirm.
-- =============================================================================
INSERT INTO food_categories (code, name_en, default_storage_type, is_perishable, active) VALUES
    ('COOKED_MEALS',          'Cooked Meals',              'REFRIGERATED', true,  true),
    ('DRY_RATIONS',           'Dry Rations & Grains',      'AMBIENT',      false, true),
    ('FRESH_PRODUCE',         'Fresh Fruits & Vegetables', 'REFRIGERATED', true,  true),
    ('BAKERY_ITEMS',          'Bakery & Bread Items',      'AMBIENT',      true,  true),
    ('DAIRY_AND_EGGS',        'Dairy & Eggs',              'REFRIGERATED', true,  true),
    ('FROZEN_ITEMS',          'Frozen Foods',              'FROZEN',       true,  true),
    ('BEVERAGES',             'Water & Beverages',         'AMBIENT',      false, true),
    ('NUTRITION_SUPPLEMENTS', 'Infant & Nutrition Packs',  'AMBIENT',      false, true);

-- =============================================================================
-- Seed Standard Allergens
-- Safety note: Undeclared allergen information on a donation must always be
-- treated as unknown, never as evidence that the food is allergen-free.
-- =============================================================================
INSERT INTO allergens (code, name_en) VALUES
    ('PEANUTS',   'Peanuts'),
    ('TREE_NUTS', 'Tree Nuts'),
    ('DAIRY',     'Dairy / Milk'),
    ('GLUTEN',    'Gluten / Wheat'),
    ('SOY',       'Soy'),
    ('EGGS',      'Eggs'),
    ('SHELLFISH', 'Shellfish'),
    ('FISH',      'Fish'),
    ('SESAME',    'Sesame');
