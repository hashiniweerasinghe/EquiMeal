package com.equimeal.reference.dto;

import com.equimeal.reference.entity.District;

/**
 * Public read-only summary of a Sri Lankan administrative district.
 */
public record DistrictResponse(
        Short id,
        String code,
        String nameEn,
        String province
) {
    public static DistrictResponse from(District district) {
        return new DistrictResponse(
                district.getId(),
                district.getCode(),
                district.getNameEn(),
                district.getProvince()
        );
    }
}
