package com.equimeal.reference.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.Objects;

/**
 * Reference entity representing one of Sri Lanka's 25 administrative districts.
 */
@Entity
@Table(name = "districts")
public class District {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Short id;

    @Column(name = "code", nullable = false, unique = true, length = 10)
    private String code;

    @Column(name = "name_en", nullable = false, unique = true, length = 60)
    private String nameEn;

    @Column(name = "name_si", length = 100)
    private String nameSi;

    @Column(name = "name_ta", length = 100)
    private String nameTa;

    @Column(name = "province", nullable = false, length = 60)
    private String province;

    @Column(name = "centroid_lat", nullable = false, precision = 9, scale = 6)
    private BigDecimal centroidLat;

    @Column(name = "centroid_lng", nullable = false, precision = 9, scale = 6)
    private BigDecimal centroidLng;

    protected District() {}

    public Short getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getNameSi() {
        return nameSi;
    }

    public String getNameTa() {
        return nameTa;
    }

    public String getProvince() {
        return province;
    }

    public BigDecimal getCentroidLat() {
        return centroidLat;
    }

    public BigDecimal getCentroidLng() {
        return centroidLng;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof District other)) return false;
        return id != null && Objects.equals(id, other.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
