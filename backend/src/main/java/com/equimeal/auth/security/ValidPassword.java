package com.equimeal.auth.security;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Validates raw password inputs according to OWASP ASVS / NIST SP 800-63B guidance
 * without trimming spaces or imposing legacy character-class composition rules.
 */
@Documented
@Constraint(validatedBy = PasswordConstraintValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {

    String message() default "Password must be 15 to 128 characters, not blank, and not trivially repetitive.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
