import pytest

from api.schema import TYPES_PATH, to_typescript, types_text


def test_the_web_app_has_the_latest_types() -> None:
    assert TYPES_PATH.read_text(encoding="utf-8") == types_text(), (
        "The models changed. Run `pnpm gen:api` in web/"
    )


@pytest.mark.parametrize(
    ("schema", "typescript"),
    [
        ({"type": "integer"}, "number"),
        ({"$ref": "#/components/schemas/Site"}, "Site"),
        ({"const": "ok", "type": "string"}, '"ok"'),
        ({"enum": ["a", "b"], "type": "string"}, '"a" | "b"'),
        ({"anyOf": [{"type": "number"}, {"type": "null"}]}, "number | null"),
        ({"type": "array", "items": {"type": "string"}}, "(string)[]"),
        ({"prefixItems": [{"type": "number"}] * 2}, "[number, number]"),
        (
            {"type": "object", "additionalProperties": {"type": "string"}},
            "Record<string, string>",
        ),
    ],
)
def test_translations(schema: dict, typescript: str) -> None:
    assert to_typescript(schema) == typescript


def test_refuses_what_it_does_not_know() -> None:
    with pytest.raises(ValueError, match="can't translate"):
        to_typescript({"type": "mystery"})
