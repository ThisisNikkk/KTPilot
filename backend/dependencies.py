"""Static analysis of small, flat, reviewed source bundles. Never execute inputs."""

import ast
import re
from html.parser import HTMLParser
from pathlib import PurePosixPath


def cite(files, path, line):
    return dict(path=path, line=line, quote=files[path].splitlines()[line - 1])


def imports(files, path, tree, data):
    bindings = {}
    for node in tree.body:
        if not isinstance(node, (ast.Import, ast.ImportFrom)):
            continue
        for item in node.names:
            module = item.name
            symbol = None
            if isinstance(node, ast.ImportFrom):
                if node.level > 1:
                    continue
                if node.module:
                    module, symbol = node.module, item.name
            target = str(PurePosixPath(path).with_name(module + ".py"))
            if target in files:
                bindings[item.asname or item.name] = (target, symbol)
                data["dependencies"].append(
                    dict(source=path, target=target, **cite(files, path, node.lineno))
                )
    return bindings


def analyze(files: dict[str, str], revision: str) -> dict:
    data: dict = dict(
        revision=revision, nodes=[], dependencies=[], edges=[], unknown=[], paths=[]
    )
    trees = {p: ast.parse(src) for p, src in files.items() if p.endswith(".py")}
    functions = {}
    for path, tree in trees.items():
        for fn in tree.body:
            if isinstance(fn, (ast.FunctionDef, ast.AsyncFunctionDef)):
                key = f"{path}#{fn.name}"
                functions[key] = (path, fn)
                data["nodes"].append(
                    dict(
                        id=key,
                        symbol=fn.name,
                        layer="service",
                        **cite(files, path, fn.lineno),
                    )
                )

    bindings = {p: imports(files, p, tree, data) for p, tree in trees.items()}
    nodes = {n["id"]: n for n in data["nodes"]}
    routes: dict[tuple[str, str], list] = {}
    flags = {
        p: {
            n.targets[0].id
            for n in tree.body
            if isinstance(n, ast.Assign)
            and isinstance(n.targets[0], ast.Name)
            and isinstance(n.value, ast.Constant)
            and n.value.value is False
        }
        for p, tree in trees.items()
    }
    for key, (path, fn) in functions.items():
        for dec in fn.decorator_list:
            if (
                isinstance(dec, ast.Call)
                and isinstance(dec.func, ast.Attribute)
                and dec.func.attr in {"get", "post"}
                and dec.args
                and isinstance(dec.args[0], ast.Constant)
                and isinstance(dec.args[0].value, str)
            ):
                route = (dec.func.attr.upper(), dec.args[0].value)
                routes.setdefault(route, []).append(
                    (key, cite(files, path, dec.lineno))
                )
                nodes[key]["layer"] = "api"
        guards = {
            child: branch.test.id
            for branch in ast.walk(fn)
            if isinstance(branch, ast.IfExp) and isinstance(branch.test, ast.Name)
            for child in ast.walk(branch.body)
        }
        shadowed = {n.arg for n in ast.walk(fn) if isinstance(n, ast.arg)}
        shadowed.update(
            n.id
            for n in ast.walk(fn)
            if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)
        )
        for call in ast.walk(fn):
            if not isinstance(call, ast.Call):
                continue
            evidence = cite(files, path, call.lineno)
            callee = call.func
            target = None
            if isinstance(callee, ast.Name) and callee.id not in shadowed:
                module, symbol = bindings[path].get(callee.id, (path, callee.id))
                target = f"{module}#{symbol}"
            elif isinstance(callee, ast.Attribute) and isinstance(
                callee.value, ast.Name
            ):
                name = callee.value.id
                if name in bindings[path] and name not in shadowed:
                    module, symbol = bindings[path][name]
                    if symbol is None:
                        target = f"{module}#{callee.attr}"
            if target in functions:
                guard = guards.get(call)
                data["edges"].append(
                    dict(
                        source=key,
                        target=target,
                        kind="call",
                        guard=guard,
                        disabled=guard in flags[path],
                        confidence="inferred",
                        **evidence,
                    )
                )
            elif isinstance(callee, ast.Attribute) and callee.attr == "execute":
                statement = call.args[0] if call.args else None
                sql = statement.value if isinstance(statement, ast.Constant) else None
                match = (
                    re.fullmatch(r"SELECT [\w (),*]+ FROM ([a-z_]\w*)", sql, re.I)
                    if isinstance(sql, str)
                    else None
                )
                if not match:
                    data["unknown"].append(
                        dict(source=key, reason="Unsupported SQL", **evidence)
                    )
                    continue
                table = "table:" + match[1]
                nodes[key]["layer"] = "repository"
                nodes.setdefault(
                    table, dict(id=table, symbol=match[1], layer="database", **evidence)
                )
                data["edges"].append(
                    dict(
                        source=key,
                        target=table,
                        kind="query",
                        operation="SELECT",
                        confidence="inferred",
                        **evidence,
                    )
                )
            else:
                data["unknown"].append(
                    dict(source=key, reason="Unresolved call", **evidence)
                )
    for path, source in files.items():
        if not path.endswith(".html"):
            continue
        parser = Forms()
        parser.feed(source)
        parser.close()
        for line, method, action in parser.forms:
            key = f"{path}#form:{line}"
            evidence = cite(files, path, line)
            nodes[key] = dict(id=key, symbol=action, layer="ui", **evidence)
            matches = routes.get((method, action), [])
            if len(matches) != 1:
                data["unknown"].append(
                    dict(source=key, reason="Missing or ambiguous route", **evidence)
                )
                continue
            handler, location = matches[0]
            data["edges"].insert(
                0,
                dict(
                    source=key,
                    target=handler,
                    kind="http",
                    method=method,
                    route=action,
                    handler=location,
                    confidence="inferred",
                    **evidence,
                ),
            )
    data["nodes"] = list(nodes.values())
    data["paths"] = checkout_paths(nodes, data["edges"])
    lines = ["Inferred path: " + " -> ".join(chain) for chain in data["paths"]]
    for edge in data["edges"]:
        state = f" (disabled by {edge['guard']})" if edge.get("disabled") else ""
        lines.append(f"{edge['source']} -> {edge['target']}{state}")
    data["text"] = "\n".join(lines)
    return data


class Forms(HTMLParser):
    def __init__(self):
        super().__init__()
        self.forms: list[tuple[int, str, str]] = []

    def handle_starttag(self, tag, attrs):
        if tag == "form":
            values = dict(attrs)
            self.forms.append(
                (
                    self.getpos()[0],
                    (values.get("method") or "get").upper(),
                    values.get("action") or "",
                )
            )


def checkout_paths(nodes, edges):
    paths = [[key] for key, node in nodes.items() if node["layer"] == "ui"]
    for layer in ("api", "service", "repository", "database"):
        paths = [
            chain + [edge["target"]]
            for chain in paths
            for edge in edges
            if edge["source"] == chain[-1]
            and not edge.get("disabled")
            and nodes[edge["target"]]["layer"] == layer
        ]
    return paths
