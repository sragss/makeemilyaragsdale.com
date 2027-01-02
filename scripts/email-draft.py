"""Package the rendered preview as an unsent multipart message."""
from email.message import EmailMessage
from email import policy
from pathlib import Path
import html
import re

preview = Path("exports/wedding-email.html").read_text()
message = EmailMessage(policy=policy.SMTP)
message["X-Unsent"] = "1"
message["Subject"] = html.unescape(re.search(r"<title>(.*?)</title>", preview)[1])
body = preview.split("<body", 1)[1].split(">", 1)[1].split("</body>")[0]
plain = re.sub(r'<a href="([^"]+)"[^>]*>(.*?)</a>', r"\2 (\1)", body)
plain = re.sub(r"<br\s*/?>", "\n", plain)
plain = re.sub(r"(<strong style=[^>]+>.*?</strong>)", r"\1\n", plain)
plain = plain.replace("</p>", "\n\n")
message.set_content(html.unescape(re.sub(r"<[^>]*>", "", plain)).strip())
message.add_alternative(preview, subtype="html")
Path("exports/guest-email.eml").write_bytes(message.as_bytes())
