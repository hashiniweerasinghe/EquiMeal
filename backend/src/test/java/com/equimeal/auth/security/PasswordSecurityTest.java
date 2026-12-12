package com.equimeal.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.equimeal.common.exception.BusinessException;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.NotNull;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

class PasswordSecurityTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
    private final PasswordPolicyValidator contextualValidator = new PasswordPolicyValidator();
    private final Argon2PasswordEncoder encoder = new Argon2PasswordEncoder(16, 32, 1, 19456, 2);

    private record PasswordHolder(@NotNull @ValidPassword String password) {}

    @Test
    void argon2idUsesSaltedEncodingAndDoesNotTruncateLongOrSpacePaddedPassphrases() {
        String longPassphrase = "  " + "SriLankaCommunityKitchen".repeat(3) + "-75thCharA  ";
        String alteredTail = "  " + "SriLankaCommunityKitchen".repeat(3) + "-75thCharB  ";
        String trimmedVersion = longPassphrase.trim();

        String hash1 = encoder.encode(longPassphrase);
        String hash2 = encoder.encode(longPassphrase);

        assertThat(hash1).startsWith("$argon2id$");
        assertThat(hash1).isNotEqualTo(hash2);
        assertThat(hash1).doesNotContain(longPassphrase);
        assertThat(encoder.matches(longPassphrase, hash1)).isTrue();
        assertThat(encoder.matches(alteredTail, hash1)).isFalse();
        assertThat(encoder.matches(trimmedVersion, hash1)).isFalse();
    }

    @Test
    void acceptsValidMinimumMaximumAndUnicodePassphrasesWithoutCompositionRules() {
        String exact15LowerOnly = "correcthorsebat";
        String unicodePassphrase = "සිංහල ආහාර බෙදාහැරීම 2026";
        String max128 = "a1b2c3d4e5f6g7h8".repeat(8);

        assertThat(validator.validate(new PasswordHolder(exact15LowerOnly))).isEmpty();
        assertThat(validator.validate(new PasswordHolder(unicodePassphrase))).isEmpty();
        assertThat(validator.validate(new PasswordHolder(max128))).isEmpty();
    }

    @Test
    void rejectsTooShortTooLongBlankRepetitiveAndCommonWeakPasswords() {
        assertViolations("fourteenchars1", 1);
        assertViolations("a".repeat(129), 1);
        assertViolations("               ", 1);
        assertViolations("aaaaaaaaaaaaaaa", 1);
        assertViolations("abababababababa", 1);
        assertViolations("password1234567", 1);
    }

    @Test
    void rejectsPasswordsMatchingUserEmailOrFullNameContext() {
        assertThatThrownBy(() -> contextualValidator.validateContextualStrength(
                "donor.account@equimeal.lk",
                "donor.account@equimeal.lk",
                "Amaya Perera"
        ))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getFieldErrors()).containsKey("password"));

        assertThatThrownBy(() -> contextualValidator.validateContextualStrength(
                "amaya perera   ",
                "someone@equimeal.lk",
                "Amaya Perera   "
        ))
                .isInstanceOf(BusinessException.class);
    }

    private void assertViolations(String candidate, int expectedCount) {
        Set<ConstraintViolation<PasswordHolder>> violations = validator.validate(new PasswordHolder(candidate));
        assertThat(violations).hasSize(expectedCount);
    }
}
