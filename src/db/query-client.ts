export type CypherQueryMode = "read" | "write";

export interface CypherQueryClient {
  executeCypher(query: string, options?: { mode?: CypherQueryMode }): Promise<unknown[]>;
}

export interface GremlinQueryClient {
  executeGremlin(query: string): Promise<unknown>;
}

export interface GraphQueryClient extends CypherQueryClient, GremlinQueryClient {}
