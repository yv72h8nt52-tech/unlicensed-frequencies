"""Result types shared by the checks, rules and report."""
from dataclasses import dataclass
from typing import Literal

# A failed check is "not_checked", never "nothing_found".
Status = Literal["found", "nothing_found", "not_checked"]


@dataclass
class CheckResult:
    name: str
    status: Status
    source_url: str
    checked_at: str  # UTC, ISO 8601
    data: dict
    error: str | None = None
