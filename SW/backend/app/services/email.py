import logging
import smtplib
from email.message import EmailMessage

from app.core import config

logger = logging.getLogger(__name__)


def send_password_reset_code(to_email: str, username: str, code: str, minutes: int) -> None:
    """Send the recovery code. Never raises: it runs in a background task after the response."""
    if not config.SMTP_HOST:
        # Development without a mail server: the code only appears in the server log
        logger.warning("SMTP is not configured. Password reset code for %s: %s", to_email, code)
        return

    message = EmailMessage()
    message["Subject"] = "Your CorPost password reset code"
    message["From"] = config.SMTP_FROM
    message["To"] = to_email
    message.set_content(
        f"Hi {username},\n\n"
        f"Your CorPost password reset code is: {code}\n\n"
        f"It expires in {minutes} minutes. "
        "If you did not request it, you can ignore this email: your password has not changed.\n"
    )

    try:
        if config.SMTP_PORT == 465:
            smtp = smtplib.SMTP_SSL(config.SMTP_HOST, config.SMTP_PORT, timeout=10)
        else:
            smtp = smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=10)
        with smtp:
            if config.SMTP_PORT != 465:
                smtp.starttls()
            if config.SMTP_USER:
                smtp.login(config.SMTP_USER, config.SMTP_PASSWORD)
            smtp.send_message(message)
    except Exception:
        logger.exception("Could not send the password reset email to %s", to_email)
