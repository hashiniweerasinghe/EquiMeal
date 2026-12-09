package com.equimeal.common.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Arrays;

/**
 * Supported EquiMeal UI and notification locales.
 */
public enum LocaleCode {
    EN("en"),
    SI("si"),
    TA("ta");

    private final String code;

    LocaleCode(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    public static LocaleCode fromCode(String code) {
        return Arrays.stream(values())
                .filter(value -> value.code.equals(code))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unsupported locale code: " + code));
    }

    @Converter(autoApply = true)
    public static class LocaleCodeConverter implements AttributeConverter<LocaleCode, String> {
        @Override
        public String convertToDatabaseColumn(LocaleCode attribute) {
            return attribute == null ? null : attribute.getCode();
        }

        @Override
        public LocaleCode convertToEntityAttribute(String dbData) {
            return dbData == null ? null : LocaleCode.fromCode(dbData);
        }
    }
}
