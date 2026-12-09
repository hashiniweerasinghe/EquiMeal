package com.equimeal.reference.entity;

import com.equimeal.common.enums.StorageType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/**
 * Normalized food category catalog with informational storage defaults.
 */
@Entity
@Table(name = "food_categories")
public class FoodCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Short id;

    @Column(name = "code", nullable = false, unique = true, length = 40)
    private String code;

    @Column(name = "name_en", nullable = false, unique = true, length = 80)
    private String nameEn;

    @Enumerated(EnumType.STRING)
    @Column(name = "default_storage_type", nullable = false, length = 20)
    private StorageType defaultStorageType;

    @Column(name = "is_perishable", nullable = false)
    private boolean perishable;

    @Column(name = "active", nullable = false)
    private boolean active;

    protected FoodCategory() {}

    public Short getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getNameEn() {
        return nameEn;
    }

    public StorageType getDefaultStorageType() {
        return defaultStorageType;
    }

    public boolean isPerishable() {
        return perishable;
    }

    public boolean isActive() {
        return active;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof FoodCategory other)) return false;
        return id != null && Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
