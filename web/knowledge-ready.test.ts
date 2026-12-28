import { test, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Workspace from "./app/projects/knowledge/workspace";

test("the offline sample does not offer editable search before hydration", () => {
  const html = renderToStaticMarkup(createElement(Workspace, {}));
  expect(html).toContain("Published knowledge");
  expect(
    html.match(/<input[^>]*aria-label="Search publications"[^>]*>/)?.[0] ??
      "disabled",
  ).toContain("disabled");
});
