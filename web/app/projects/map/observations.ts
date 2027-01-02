import "server-only";
import ts from "typescript";

// These summaries describe syntax only. Do not infer success, identity or
// persistence from the names of functions or their return variables.
function assignment(statement: ts.Statement | undefined) {
  if (!statement || !ts.isVariableStatement(statement)) return;
  const declarations = statement.declarationList.declarations;
  if (declarations.length !== 1) return;
  const { name, initializer } = declarations[0];
  if (ts.isIdentifier(name) && initializer)
    return { name: name.text, value: initializer };
}

export function shortCircuit(statement: ts.Statement) {
  const binding = assignment(statement);
  if (!binding || !ts.isBinaryExpression(binding.value)) return;
  const { left, right, operatorToken } = binding.value;
  const condition =
    operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
      ? "truthy"
      : operatorToken.kind === ts.SyntaxKind.BarBarToken
        ? "falsy"
        : operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken
          ? "null or undefined"
          : undefined;
  if (!condition) return;
  if (ts.isIdentifier(left) && ts.isCallExpression(right)) {
    const call = right.getText().includes("\n")
      ? right.expression.getText()
      : right.getText();
    return `To compute ${binding.name}, ${call} runs only if ${left.text} is ${condition}.`;
  }
  if (
    !ts.isObjectLiteralExpression(right) &&
    !ts.isArrayLiteralExpression(right)
  )
    return;
  const expression = ts.isParenthesizedExpression(left)
    ? left.expression
    : left;
  const source = ts.isAwaitExpression(expression)
    ? "the result of awaiting " + expression.expression.getText()
    : expression.getText();
  const literal = right
    .getText()
    .replace(/\s*\r?\n\s*/g, " ")
    .replace(/,\s*}$/, " }");
  return `If ${source} is ${condition}, the value assigned to ${binding.name} is ${literal}.`;
}

// Only describe straight-line calls. A short-circuit callback guards that
// single expression, not the rest of the block.
export function guardedCalls(
  guards: ts.Expression[],
  body: ts.Statement,
  previous: ts.Statement | undefined,
) {
  const binding = assignment(previous);
  if (!binding || !previous) return;
  const statements = ts.isBlock(body) ? body.statements : [body];
  const calls: string[] = [];
  for (const statement of statements) {
    if (!ts.isExpressionStatement(statement)) return;
    const expr = statement.expression;
    if (
      ts.isBinaryExpression(expr) &&
      expr.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
      ts.isIdentifier(expr.left) &&
      ts.isCallExpression(expr.right) &&
      ts.isIdentifier(expr.right.expression) &&
      expr.right.expression.text === expr.left.text
    ) {
      calls.push(
        `${expr.right.getText()} (only if ${expr.left.text} is truthy)`,
      );
      continue;
    }
    if (!ts.isCallExpression(expr)) return;
    const call = expr;
    if (
      call.questionDotToken ||
      call.expression.flags & ts.NodeFlags.OptionalChain
    )
      return;
    calls.push(call.getText().replace(/\s*\r?\n\s*/g, ""));
  }
  if (!calls.length) return;
  const actions = calls.join(", then ");
  const first = guards[0];
  if (
    ts.isAwaitExpression(binding.value) &&
    ts.isCallExpression(binding.value.expression) &&
    guards.length === 1 &&
    ts.isIdentifier(first) &&
    first.text === binding.name
  )
    return `If awaiting ${binding.value.expression.getText()} yields a truthy result, the code calls ${actions}.`;
  const short = shortCircuit(previous);
  if (
    !short ||
    !guards.some((g) =>
      ts.isIdentifier(g)
        ? g.text === binding.name
        : ts.isBinaryExpression(g) &&
          ts.isIdentifier(g.left) &&
          g.left.text === binding.name,
    )
  )
    return;
  const conditions = guards.map((g) =>
    ts.isIdentifier(g) ? g.text + " is truthy" : "(" + g.getText() + ") holds",
  );
  return `${short} If ${conditions.join(" and ")}, the code calls ${actions}.`;
}

// An error handler can return an existing match even for a function named
// "create". Require the returned element to come from the same lookup.
export function lookupFallback(branch: ts.IfStatement) {
  const handler = branch.parent.parent;
  const body = branch.thenStatement;
  if (
    !handler ||
    !ts.isCatchClause(handler) ||
    handler.block !== branch.parent ||
    !ts.isBlock(body) ||
    body.statements.length !== 2
  )
    return;
  const [lookup, result] = body.statements;
  const binding = assignment(lookup);
  if (
    !binding ||
    !ts.isAwaitExpression(binding.value) ||
    !ts.isCallExpression(binding.value.expression) ||
    !ts.isReturnStatement(result) ||
    !result.expression ||
    !ts.isElementAccessExpression(result.expression)
  )
    return;
  const item = result.expression;
  const list = item.expression;
  const root = ts.isPropertyAccessExpression(list) ? list.expression : list;
  if (
    !ts.isIdentifier(root) ||
    root.text !== binding.name ||
    item.argumentExpression.getText() !== "0"
  )
    return;
  const owner = ts.findAncestor(handler, ts.isFunctionLike);
  const name =
    owner &&
    (ts.isVariableDeclaration(owner.parent) ? owner.parent.name : owner.name);
  const scope = name && ts.isIdentifier(name) ? name.text + " " : "";
  const call = binding.value.expression;
  const filters = call.arguments[0];
  const filter =
    filters &&
    ts.isArrayLiteralExpression(filters) &&
    filters.elements.length === 1
      ? filters.elements[0]
      : undefined;
  const key =
    filter &&
    ts.isCallExpression(filter) &&
    filter.expression.getText() === "Query.equal"
      ? filter.arguments[0]
      : undefined;
  const query =
    key &&
    ts.isStringLiteral(key) &&
    call.expression.getText().endsWith(".list")
      ? call.expression.getText() +
        " to look up existing records by " +
        key.text
      : call.getText().replace(/\s*\r?\n\s*/g, "");
  return {
    handler,
    claim: `In the ${scope}error handler, if ${branch.expression.getText()}, the code calls ${query} and returns the first result, if any (${item.getText()}).`,
  };
}
