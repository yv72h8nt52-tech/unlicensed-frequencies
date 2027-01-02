"""Turn what the user pasted into a safe hostname, or refuse it."""
import re
import unicodedata
from urllib.parse import urlsplit


class InvalidDomain(ValueError):
    """The input is not a public domain name.

    Messages never repeat the input, which may be someone's email address.
    """


_LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\Z")
# A real top-level domain is alphabetic or punycode, so this also rejects IP addresses.
_TLD = re.compile(r"(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})\Z")
# Private names, which must not be sent to outside services.
_PRIVATE = {"localhost", "local", "internal", "lan", "arpa"}


def normalise(raw: str) -> str:
    """Return the lowercase ASCII (punycode) hostname in a domain or web address."""
    text = raw.strip()
    if any(c.isspace() or not c.isprintable() for c in text) or "\\" in text:
        raise InvalidDomain("input contains spaces, control characters or backslashes")
    has_scheme = "://" in text
    if not has_scheme and "@" in text.split("/", 1)[0]:
        raise InvalidDomain("this looks like an email address; give the domain only")
    try:
        parts = urlsplit(text if has_scheme else "//" + text)
        host = parts.hostname or ""
    except ValueError:
        raise InvalidDomain("not a valid domain or web address") from None
    if has_scheme and parts.scheme not in ("http", "https"):
        raise InvalidDomain("only http and https addresses are accepted")

    host = unicodedata.normalize("NFKC", host).replace("。", ".").lower()
    labels = [_to_ascii(label) for label in host.removesuffix(".").split(".")]
    name = ".".join(labels)
    if (len(labels) < 2 or len(name) > 253
            or not all(_LABEL.match(label) for label in labels)
            or not _TLD.match(labels[-1]) or labels[-1] in _PRIVATE):
        raise InvalidDomain("not a public domain name")
    return name


def _to_ascii(label: str) -> str:
    # Not the "idna" codec: it silently rewrites some letters into other ones.
    if label.isascii():
        return label
    if any(unicodedata.category(c)[0] not in "LMN" and c != "-" for c in label):
        raise InvalidDomain("the name contains symbols or invisible characters")
    return "xn--" + label.encode("punycode").decode("ascii")
