import pytest

from app.core.exceptions import ValidationException
from app.validation.validators import (
    _contains_control_characters,
    validate_device_id,
    validate_email,
    validate_password,
    validate_username,
)


def code_of(fn, value):
    with pytest.raises(ValidationException) as exc:
        fn(value)
    return exc.value.code


class TestEmail:
    def test_normalized_to_lowercase_and_stripped(self):
        assert validate_email("  Ana@Example.COM ") == "ana@example.com"

    @pytest.mark.parametrize("value,code", [
        ("", "EMAIL_EMPTY"),
        ("   ", "EMAIL_EMPTY"),
        ("a@b", "EMAIL_TOO_SHORT"),
        ("a" * 250 + "@x.com", "EMAIL_TOO_LONG"),
        ("an a@example.com", "EMAIL_CONTAINS_SPACES"),
        ("a\x00na@example.com", "EMAIL_CONTROL_CHARACTERS"),
        ("not-an-email", "EMAIL_INVALID_CHARACTERS"),
        ("ana@@example.com", "EMAIL_INVALID_CHARACTERS"),
        ("ana@example", "EMAIL_INVALID_CHARACTERS"),
    ])
    def test_invalid(self, value, code):
        assert code_of(validate_email, value) == code


class TestUsername:
    @pytest.mark.parametrize("value", ["abc", "Ana_23", "José-1", "a" * 30])
    def test_valid(self, value):
        assert validate_username(value) == value

    def test_stripped(self):
        assert validate_username("  ana  ") == "ana"

    @pytest.mark.parametrize("value,code", [
        ("", "USERNAME_EMPTY"),
        ("ab", "USERNAME_TOO_SHORT"),
        ("a" * 31, "USERNAME_TOO_LONG"),
        ("an a", "USERNAME_CONTAINS_SPACES"),
        ("an\ta", "USERNAME_CONTROL_CHARACTERS"),  # control check runs before the spaces check
        ("ana!", "USERNAME_INVALID_CHARACTERS"),
    ])
    def test_invalid(self, value, code):
        assert code_of(validate_username, value) == code


class TestPassword:
    def test_not_stripped_or_altered(self):
        assert validate_password("Secret123") == "Secret123"

    @pytest.mark.parametrize("value,code", [
        ("", "PASSWORD_EMPTY"),
        ("short1", "PASSWORD_TOO_SHORT"),
        ("a" * 65, "PASSWORD_TOO_LONG"),
        ("pass word1", "PASSWORD_CONTAINS_SPACES"),
        (" Secret123", "PASSWORD_CONTAINS_SPACES"),  # not stripped, so the space is rejected
        ("Secret\x07123", "PASSWORD_CONTROL_CHARACTERS"),
    ])
    def test_invalid(self, value, code):
        assert code_of(validate_password, value) == code


class TestDeviceId:
    def test_uppercased_and_stripped(self):
        assert validate_device_id(" 0123456789abcdef ") == "0123456789ABCDEF"

    @pytest.mark.parametrize("value,code", [
        ("", "DEVICE_ID_EMPTY"),
        ("ABC", "DEVICE_ID_TOO_SHORT"),
        ("0" * 17, "DEVICE_ID_TOO_LONG"),
        ("0123 456789ABCDE", "DEVICE_ID_CONTAINS_SPACES"),
        ("0123456789ABCDEG", "DEVICE_ID_INVALID_CHARACTERS"),
        ("0123456789ABCD-F", "DEVICE_ID_INVALID_CHARACTERS"),
    ])
    def test_invalid(self, value, code):
        assert code_of(validate_device_id, value) == code


def test_control_character_detection():
    assert _contains_control_characters("a\nb")
    assert _contains_control_characters("a\x7fb")
    assert _contains_control_characters("a\x85b")
    assert not _contains_control_characters("abc áñ")
