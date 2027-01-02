import pytest

from dc.validate import InvalidDomain, normalise


def test_url_reduces_to_host():
    assert normalise(" https://Example.COM./login?x=1 ") == "example.com"


def test_idn_becomes_punycode():
    assert normalise("bücher.example") == "xn--bcher-kva.example"


@pytest.mark.parametrize("raw,host", [
    ("example.com/login", "example.com"),
    ("http://shop.example.co.uk:8443/a#b", "shop.example.co.uk"),
    ("https://paypal.com@evil.example/", "evil.example"),
    ("XN--BCHER-KVA.example", "xn--bcher-kva.example"),
])
def test_accepts(raw, host):
    assert normalise(raw) == host


def test_sharp_s_is_not_turned_into_another_domain():
    # The old stdlib "idna" codec maps faß to fass, which is a different domain.
    assert normalise("faß.de") == "xn--fa-hia.de"


@pytest.mark.parametrize("bad", ["", "localhost", "127.0.0.1", "[::1]",
    "a@example.com", "exa mple.com", "-a.com", "a.com;rm -rf"])
def test_rejects(bad):
    with pytest.raises(InvalidDomain):
        normalise(bad)


@pytest.mark.parametrize("bad", [
    "127.1", "0x7f.0.0.0x1", "http://[::1]/", "a_b.com", "a..com",
    "printer.local", "app.localhost", "db.internal", "1.0.0.127.in-addr.arpa",
    "ftp://example.com", "mailto:a@example.com", "http://example.com\\@evil.example",
    "exa\nmple.com", "exa​mple.com", "a" * 64 + ".com",
    "http://[broken", ".".join(["a" * 60] * 5) + ".com",
])
def test_rejects_more(bad):
    with pytest.raises(InvalidDomain):
        normalise(bad)


def test_error_does_not_repeat_the_input():
    with pytest.raises(InvalidDomain) as caught:
        normalise("jonas@example.com")
    assert "jonas" not in str(caught.value)
