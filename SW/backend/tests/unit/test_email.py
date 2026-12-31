import logging

from app.core import config
from app.services import email as email_service


def test_without_smtp_the_code_goes_to_the_log(monkeypatch, caplog):
    monkeypatch.setattr(config, "SMTP_HOST", "")
    with caplog.at_level(logging.WARNING):
        email_service.send_password_reset_code("ana@example.com", "ana", "123456", 15)
    assert "123456" in caplog.text


def test_with_smtp_the_email_is_sent(monkeypatch):
    calls = []

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            calls.append(("connect", host, port))

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def starttls(self):
            calls.append(("starttls",))

        def login(self, user, password):
            calls.append(("login", user))

        def send_message(self, message):
            calls.append(("send", message["To"], message["Subject"], message.get_content()))

    monkeypatch.setattr(config, "SMTP_HOST", "smtp.test")
    monkeypatch.setattr(config, "SMTP_PORT", 587)
    monkeypatch.setattr(config, "SMTP_USER", "bot@test")
    monkeypatch.setattr(config, "SMTP_PASSWORD", "pw")
    monkeypatch.setattr("smtplib.SMTP", FakeSMTP)

    email_service.send_password_reset_code("ana@example.com", "ana", "654321", 15)

    assert ("starttls",) in calls and ("login", "bot@test") in calls
    send = next(c for c in calls if c[0] == "send")
    assert send[1] == "ana@example.com" and "654321" in send[3]


def test_smtp_failure_never_raises(monkeypatch):
    def boom(*args, **kwargs):
        raise OSError("no network")

    monkeypatch.setattr(config, "SMTP_HOST", "smtp.test")
    monkeypatch.setattr("smtplib.SMTP", boom)
    email_service.send_password_reset_code("ana@example.com", "ana", "123456", 15)  # must not raise
