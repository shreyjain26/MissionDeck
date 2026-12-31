"""Writes web/src/api/types.ts, so the web app and the API can't drift apart.

Every Pydantic model becomes a TypeScript type with the same name and fields.
Run with: uv run python -m api.schema   (`pnpm gen:api` does this for you)
"""

import json
from pathlib import Path

from api.main import app

TYPES_PATH = Path(__file__).parents[1] / "web" / "src" / "api" / "types.ts"
HEADER = "// Made by api/schema.py from the Pydantic models. Don't edit: run `pnpm gen:api`.\n"

SIMPLE = {
    "string": "string",
    "integer": "number",
    "number": "number",
    "boolean": "boolean",
    "null": "null",
}
NOT_OURS = {"HTTPValidationError", "ValidationError"}  # FastAPI's own error messages


def types_text() -> str:
    schemas = app.openapi()["components"]["schemas"]
    types = [HEADER]
    for name, schema in schemas.items():
        if name in NOT_OURS:
            continue
        fields = "".join(
            f"  {field}: {to_typescript(part)}\n"
            for field, part in schema["properties"].items()
        )
        types.append(f"export type {name} = {{\n{fields}}}\n")
    return "\n".join(types)


def to_typescript(schema: dict) -> str:
    """One field's type. Anything we don't use yet is an error, not a wrong type."""
    if "$ref" in schema:
        return schema["$ref"].rpartition("/")[2]
    if "const" in schema:
        return json.dumps(schema["const"])
    if "enum" in schema:
        return " | ".join(json.dumps(value) for value in schema["enum"])
    if "anyOf" in schema:
        return " | ".join(to_typescript(part) for part in schema["anyOf"])
    if "prefixItems" in schema:
        return f"[{', '.join(to_typescript(part) for part in schema['prefixItems'])}]"
    if schema.get("type") == "array":
        return f"({to_typescript(schema['items'])})[]"
    if schema.get("type") == "object" and "additionalProperties" in schema:
        return f"Record<string, {to_typescript(schema['additionalProperties'])}>"
    if schema.get("type") in SIMPLE:
        return SIMPLE[schema["type"]]
    raise ValueError(f"api/schema.py can't translate this yet: {schema}")


if __name__ == "__main__":
    TYPES_PATH.write_text(types_text(), encoding="utf-8")
