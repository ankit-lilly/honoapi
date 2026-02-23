import type { CypherQueryMode } from "../query-client.js";

export function resolveCypherMode(mode: CypherQueryMode | undefined): "read" | "write" {
  if (mode === "write") {
    return "write";
  }

  return "read";
}
