"""Le SDK contre sa SOURCE, ``docs/openapi.yaml``.

Les modules generiques sont reecrits par ``python scripts/generate.py``, et la CI rejoue le script
pour verifier que ce qui est committe est ce qu'il produit. Ce test-ci garde l'autre bout : ce que
le paquet EXPOSE doit nommer exactement les operations de la description. Un SDK qui derive du
contrat est pire que pas de SDK, parce qu'on le croit.
"""

from __future__ import annotations

import re
import tomllib
from pathlib import Path

import yaml

import epovest

ROOT = Path(__file__).resolve().parents[3]
PACKAGE = Path(__file__).resolve().parents[1]

VERBS = ("get", "post", "put", "patch", "delete")

SPEC = yaml.safe_load((ROOT / "docs" / "openapi.yaml").read_text(encoding="utf-8"))
MANIFEST = tomllib.loads((PACKAGE / "pyproject.toml").read_text(encoding="utf-8"))

TRANSPORT = {"paginate", "request", "close", "aclose"}


def operation_names() -> set[str]:
    names = set()
    for item in SPEC["paths"].values():
        for verb in VERBS:
            if verb in item:
                names.add(re.sub(r"(?<!^)(?=[A-Z])", "_", item[verb]["operationId"]).lower())

    return names


def public(client: type) -> set[str]:
    return {name for name in dir(client) if not name.startswith("_")} - TRANSPORT


def test_both_clients_carry_one_method_per_operation_and_nothing_else():
    assert public(epovest.Epovest) == operation_names()
    assert public(epovest.AsyncEpovest) == operation_names()


def test_the_method_names_are_the_mcp_tool_names():
    """Une seule capacite, un seul nom : l'agent qui passe du MCP au SDK ne reapprend rien."""
    for item in SPEC["paths"].values():
        for verb in VERBS:
            operation = item.get(verb)
            tool = None if operation is None else operation.get("x-mcp-tool")
            if tool is not None:
                assert hasattr(epovest.Epovest, tool), tool


def test_every_named_object_of_the_description_is_exported():
    for name in SPEC["components"]["schemas"]:
        assert name in epovest.__all__, name
        assert hasattr(epovest, name), name


def test_every_operation_answers_a_named_type():
    for item in SPEC["paths"].values():
        for verb in VERBS:
            operation = item.get(verb)
            if operation is not None:
                expected = operation["operationId"][0].upper() + operation["operationId"][1:]
                assert hasattr(epovest, f"{expected}Response"), expected


def test_the_version_the_client_announces_is_the_version_that_is_published():
    assert epovest.VERSION == MANIFEST["project"]["version"]
