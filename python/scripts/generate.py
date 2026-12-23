"""Rewrites the generated part of the SDK from ``docs/openapi.yaml``.

    python scripts/generate.py

Three modules come out, and none of them is edited by hand:

- ``src/epovest/_models.py``, one TypedDict or Literal per named object of the API
  (datamodel-code-generator);
- ``src/epovest/_responses.py``, one type per operation, so a call is typed by what it answers;
- ``src/epovest/_operations.py``, the ``Epovest`` and ``AsyncEpovest`` classes: one method per
  operation, its query parameters spelled out as keyword arguments, carrying its summary, its
  scope and its MCP tool.

The description is the SOURCE, and the CI replays this script to check that what is committed is
what it produces: an SDK that drifts from the contract is worse than no SDK, because it is believed.
"""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parents[3]
PACKAGE = Path(__file__).resolve().parents[1] / "src" / "epovest"
SPEC = ROOT / "docs" / "openapi.yaml"

VERBS = ("get", "post", "put", "patch", "delete")
SUCCESS = ("200", "201", 200, 201)

BANNER = '"""GENERATED FILE, do not edit: ``python scripts/generate.py`` rewrites it from\n`docs/openapi.yaml`, the description of the API this SDK speaks.\n"""\n'


def main() -> None:
    spec = yaml.safe_load(SPEC.read_text(encoding="utf-8"))
    operations = collect(spec)

    models(spec)
    write(PACKAGE / "_responses.py", responses(spec, operations))
    write(PACKAGE / "_operations.py", clients(operations, set(spec["components"]["schemas"])))
    write(PACKAGE / "__init__.py", package(spec, operations))

    # Le code généré est mis en forme comme le reste du paquet : il se relit, et le garde de dérive
    # compare des octets stables plutôt que mes retours à la ligne.
    subprocess.run(
        [sys.executable, "-m", "black", "--quiet", str(PACKAGE)],
        check=True,
        cwd=PACKAGE.parents[1],
    )

    # Les fins de ligne, en DERNIER. Le générateur tourne sur Windows comme sur la CI, et un `\r`
    # de plus ferait voir au garde de dérive un fichier entier réécrit là où rien n'a bougé.
    for module in sorted(PACKAGE.glob("*.py")):
        write(module, module.read_text(encoding="utf-8"))

    print(
        f"Generated from {SPEC}: {len(operations)} operations, "
        f"{len(spec['components']['schemas'])} models."
    )


def write(target: Path, content: str) -> None:
    """Writes a module with LF endings, whatever the platform the generator runs on."""
    target.write_text(content, encoding="utf-8", newline="\n")


def collect(spec: dict[str, Any]) -> list[dict[str, Any]]:
    """Every operation of the description, in the order the paths declare them."""
    found: list[dict[str, Any]] = []

    for path, item in spec["paths"].items():
        shared = item.get("parameters", [])
        for verb in VERBS:
            operation = item.get(verb)
            if operation is None:
                continue

            name = snake(operation["operationId"])
            tool = operation.get("x-mcp-tool")
            if tool is not None and tool != name:
                raise SystemExit(
                    f"{operation['operationId']} would be named {name}, and its MCP tool is {tool}: "
                    "the two names are meant to be the same one."
                )

            found.append(
                {
                    "path": path,
                    "method": verb.upper(),
                    "id": operation["operationId"],
                    "name": name,
                    "summary": operation["summary"],
                    "description": operation.get("description", ""),
                    "scope": operation["x-scope"],
                    "tool": tool,
                    "params": re.findall(r"\{(\w+)\}", path),
                    "query": [
                        p
                        for p in resolved(spec, [*shared, *operation.get("parameters", [])])
                        if p["in"] == "query"
                    ],
                    "body": operation.get("requestBody"),
                    "response": success_schema(operation),
                }
            )

    return found


def resolved(spec: dict[str, Any], parameters: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Parameters as they read: the shared ones travel by reference (``Page``, ``TrackerId``)."""
    out = []
    for parameter in parameters:
        reference = parameter.get("$ref")
        out.append(
            spec["components"]["parameters"][reference.rsplit("/", 1)[-1]]
            if reference is not None
            else parameter
        )

    return out


def success_schema(operation: dict[str, Any]) -> dict[str, Any] | None:
    """What the operation answers when it succeeds.

    A route that answers 201 on a creation and 200 on a replay describes the same body twice: one
    shape comes out. Two shapes that really differ leave the answer open rather than picking one.
    """
    shapes = []
    for status in SUCCESS:
        answer = operation["responses"].get(status)
        if answer is None:
            continue
        schema = answer.get("content", {}).get("application/json", {}).get("schema")
        if schema is not None and schema not in shapes:
            shapes.append(schema)

    return shapes[0] if len(shapes) == 1 else None


# --------------------------------------------------------------------------------------
# _models.py
# --------------------------------------------------------------------------------------


def models(spec: dict[str, Any]) -> None:
    """The named objects of the API, by datamodel-code-generator.

    Only the ``schemas`` scope: the models it derives from paths carry names built from the URL
    (``TrackersIdSurveysGetResponse``), which would tie our public surface to the shape of a route.
    The answer types are written next door instead, named after the operation.
    """
    subprocess.run(
        [
            sys.executable,
            "-m",
            "datamodel_code_generator",
            "--input",
            str(SPEC),
            "--input-file-type",
            "openapi",
            "--openapi-scopes",
            "schemas",
            "--output-model-type",
            "typing.TypedDict",
            "--target-python-version",
            "3.11",
            "--formatters",
            "black",
            # Sans lui, l'outil DATE son en-tête, donc deux exécutions rendent deux fichiers et le
            # garde de dérive ne peut jamais être vert : il verrait l'horloge, jamais le contrat.
            "--disable-timestamp",
            "--output",
            str(PACKAGE / "_models.py"),
        ],
        check=True,
    )


# --------------------------------------------------------------------------------------
# _responses.py
# --------------------------------------------------------------------------------------


def responses(spec: dict[str, Any], operations: list[dict[str, Any]]) -> str:
    named = sorted(spec["components"]["schemas"])
    lines = [
        BANNER,
        "from __future__ import annotations",
        "",
        "from typing import Any, Literal, NotRequired, TypeAlias, TypedDict",
        "",
        "from ._models import (",
        *[f"    {name}," for name in named],
        ")",
        "",
    ]

    for operation in operations:
        title = pascal(operation["id"]) + "Response"
        schema = operation["response"]

        if schema is None or "$ref" in schema or schema.get("type") != "object":
            lines += ["", f"{title}: TypeAlias = {annotate(schema)}"]
            continue

        required = schema.get("required", [])
        lines += ["", "", f"class {title}(TypedDict):"]
        properties = schema.get("properties", {})
        if not properties:
            lines.append("    pass")
        for field, value in properties.items():
            hint = annotate(value)
            lines.append(
                f"    {field}: {hint}" if field in required else f"    {field}: NotRequired[{hint}]"
            )

    return "\n".join(lines) + "\n"


def annotate(schema: dict[str, Any] | None) -> str:
    """A JSON Schema of the description, as a Python annotation."""
    if schema is None:
        return "Any"

    if "$ref" in schema:
        return schema["$ref"].rsplit("/", 1)[-1]

    if "oneOf" in schema:
        parts = [annotate(one) for one in schema["oneOf"]]
        return " | ".join(dict.fromkeys(parts))

    if "allOf" in schema:
        return "dict[str, Any]"

    if "const" in schema:
        return f"Literal[{schema['const']!r}]"

    kind = schema.get("type")
    if isinstance(kind, list):
        return " | ".join(dict.fromkeys(annotate({**schema, "type": one}) for one in kind))

    if kind == "array":
        return f"list[{annotate(schema.get('items'))}]"

    if kind == "object":
        return f"dict[str, {annotate(schema.get('additionalProperties'))}]"

    if "enum" in schema and kind == "string":
        return (
            "Literal["
            + ", ".join(repr(value) for value in schema["enum"] if value is not None)
            + "]"
        )

    return {
        "string": "str",
        "integer": "int",
        "number": "float",
        "boolean": "bool",
        "null": "None",
    }.get(str(kind), "Any")


# --------------------------------------------------------------------------------------
# _operations.py
# --------------------------------------------------------------------------------------


def clients(operations: list[dict[str, Any]], schemas: set[str]) -> str:
    """The two client classes, and the exact names their annotations need."""
    used = set()
    for operation in operations:
        for parameter in operation["query"]:
            used |= schemas & set(
                re.findall(r"\b[A-Z][A-Za-z0-9]*\b", annotate(parameter.get("schema")))
            )

    lines = [
        BANNER,
        "from __future__ import annotations",
        "",
        "from collections.abc import Mapping",
        "from typing import Any, Literal",
        "",
        "from ._client import AsyncEpovestClient, EpovestClient, segment",
        "from ._models import (",
        *[f"    {name}," for name in sorted(used)],
        ")",
        "from ._responses import (",
        *[f"    {pascal(operation['id'])}Response," for operation in operations],
        ")",
        "",
        "",
        "class Epovest(EpovestClient):",
        '    """The Epovest API, one method per operation.',
        "",
        "    .. code-block:: python",
        "",
        "        epovest = Epovest(api_key=os.environ['EPOVEST_API_KEY'])",
        '        trackers = epovest.list_trackers()["trackers"]',
        "",
        "    Path parameters come first, the query parameters follow as keyword arguments, and a",
        "    request body goes in ``body``. A refused call raises an :class:`EpovestError` carrying",
        "    the slug of the refusal.",
        '    """',
    ]

    for operation in operations:
        lines += method(operation, is_async=False)

    lines += [
        "",
        "",
        "class AsyncEpovest(AsyncEpovestClient):",
        '    """The Epovest API on asyncio or trio, one coroutine per operation."""',
    ]

    for operation in operations:
        lines += method(operation, is_async=True)

    return "\n".join(lines) + "\n"


def package(spec: dict[str, Any], operations: list[dict[str, Any]]) -> str:
    """The public surface: the two clients, the errors, every named object, every answer type.

    Generated like the rest, because the list of objects IS the description: an object added to the
    API appears here without anyone remembering to write it down.
    """
    models = sorted(spec["components"]["schemas"])
    answers = [pascal(operation["id"]) + "Response" for operation in operations]
    clients = [
        "AsyncEpovest",
        "AsyncEpovestClient",
        "DEFAULT_BASE_URL",
        "DEFAULT_TIMEOUT",
        "Epovest",
        "EpovestClient",
        "EpovestConnectionError",
        "EpovestError",
        "VERSION",
    ]

    return "\n".join(
        [
            '"""The official Python SDK for the Epovest API.',
            "",
            "    from epovest import Epovest",
            "",
            "    epovest = Epovest(api_key=os.environ['EPOVEST_API_KEY'])",
            "    trackers = epovest.list_trackers()['trackers']",
            "",
            "The whole REST API v1 is here, one method per route, generated from the same OpenAPI",
            "description the API serves at https://epovest.com/docs/openapi.json.",
            "",
            "GENERATED FILE, do not edit: ``python scripts/generate.py`` rewrites it.",
            '"""',
            "",
            "from ._client import (",
            "    DEFAULT_BASE_URL,",
            "    DEFAULT_TIMEOUT,",
            "    VERSION,",
            "    AsyncEpovestClient,",
            "    EpovestClient,",
            "    EpovestConnectionError,",
            "    EpovestError,",
            ")",
            "from ._models import (",
            *[f"    {name}," for name in models],
            ")",
            "from ._operations import AsyncEpovest, Epovest",
            "from ._responses import (",
            *[f"    {name}," for name in answers],
            ")",
            "",
            "__all__ = [",
            *[f"    {name!r}," for name in sorted([*clients, *models, *answers])],
            "]",
            "",
        ]
    )


def method(operation: dict[str, Any], *, is_async: bool) -> list[str]:
    signature = ["self", *[f"{name}: str" for name in operation["params"]]]

    keywords = []
    for parameter in operation["query"]:
        hint = annotate(parameter.get("schema"))
        keywords.append(
            f"{parameter['name']}: {hint}"
            if parameter.get("required")
            else f"{parameter['name']}: {hint} | None = None"
        )

    if operation["body"] is not None:
        entry = "body: Mapping[str, Any]"
        keywords.insert(0, entry if operation["body"].get("required") else f"{entry} | None = None")

    if keywords:
        signature += ["*", *keywords]

    result = pascal(operation["id"]) + "Response"
    url = (
        repr(operation["path"])
        if not operation["params"]
        # `segment` echappe le `/` : un parametre de chemin qui en porte un reste DANS son segment.
        else 'f"'
        + re.sub(
            r"\{(\w+)\}",
            lambda m: "{segment('" + m.group(1) + "', " + m.group(1) + ")}",
            operation["path"],
        )
        + '"'
    )

    call = [f"        {'return await' if is_async else 'return'} self.request("]
    call.append(f"            {operation['method']!r},")
    call.append(f"            {url},")
    if operation["query"]:
        pairs = ", ".join(f"{p['name']!r}: {p['name']}" for p in operation["query"])
        call.append(f"            query={{{pairs}}},")
    if operation["body"] is not None:
        call.append("            body=body,")
    call.append("        )")

    return [
        "",
        f"    {'async ' if is_async else ''}def {operation['name']}(",
        *[f"        {part}," for part in signature],
        f"    ) -> {result}:",
        *docstring(operation),
        *call,
    ]


def docstring(operation: dict[str, Any]) -> list[str]:
    lines = [f'        """{operation["summary"]}.', ""]

    description = operation["description"].strip()
    if description:
        lines += [f"        {line}".rstrip() for line in description.split("\n")]
        lines.append("")

    tool = "" if operation["tool"] is None else f" MCP tool: ``{operation['tool']}``."
    lines.append(
        f"        ``{operation['method']} {operation['path']}``. Scope: ``{operation['scope']}``.{tool}"
    )
    lines.append('        """')

    return lines


# --------------------------------------------------------------------------------------


def snake(name: str) -> str:
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def pascal(name: str) -> str:
    return name[0].upper() + name[1:]


if __name__ == "__main__":
    main()
