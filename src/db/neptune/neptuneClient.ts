import {
  ExecuteGremlinQueryCommand,
  ExecuteOpenCypherQueryCommand,
  NeptunedataClient,
} from "@aws-sdk/client-neptunedata";
import type { CypherQueryMode, GraphQueryClient } from "../query-client.js";
import { resolveCypherMode } from "./cypherQueryRouting.js";
import {
  DEFAULT_REGION,
  NeptuneConnectionResolver,
  type NeptuneClientConfig,
  type NeptuneConnection,
} from "./neptuneConnectionResolver.js";

type NeptuneDataClients = {
  writer: NeptunedataClient;
  reader: NeptunedataClient;
};

const DEFAULT_GREMLIN_SERIALIZER = "application/vnd.gremlin-v3.0+json;types=false";

export class NeptuneQueryClient implements GraphQueryClient {
  private readonly region: string;
  private readonly connectionResolver: NeptuneConnectionResolver;
  private clientsPromise?: Promise<NeptuneDataClients>;

  constructor(config: NeptuneClientConfig = {}) {
    this.region = config.region ?? DEFAULT_REGION;
    this.connectionResolver = new NeptuneConnectionResolver(config);
  }

  static fromEnv(): NeptuneQueryClient {
    const region = process.env.AWS_REGION ?? DEFAULT_REGION;
    const secretName = process.env.NEPTUNE_SECRET_NAME;
    const secretRegion = process.env.NEPTUNE_SECRET_REGION ?? DEFAULT_REGION;
    const writerEndpoint =
      process.env.NEPTUNE_WRITER_ENDPOINT ??
      process.env.NEPTUNE_ENDPOINT ??
      process.env.NP_ENDPOINT;
    const readerEndpoint = process.env.NEPTUNE_READER_ENDPOINT ?? process.env.NP_READER_ENDPOINT;
    const port = process.env.NEPTUNE_PORT ?? process.env.NP_PORT;

    return new NeptuneQueryClient({
      region,
      secretName,
      secretRegion,
      writerEndpoint,
      readerEndpoint,
      port,
    });
  }

  async executeCypher(query: string, options?: { mode?: CypherQueryMode }): Promise<unknown[]> {
    const mode = resolveCypherMode(options?.mode);
    const clients = await this.getClients();
    const dataClient = mode === "write" ? clients.writer : clients.reader;

    const command = new ExecuteOpenCypherQueryCommand({
      openCypherQuery: query,
    });

    const response = await dataClient.send(command);

    if (!Array.isArray(response.results)) {
      return [];
    }

    return response.results as unknown[];
  }

  async executeGremlin(query: string): Promise<unknown> {
    const clients = await this.getClients();

    const command = new ExecuteGremlinQueryCommand({
      gremlinQuery: query,
      serializer: DEFAULT_GREMLIN_SERIALIZER,
    });

    const response = await clients.writer.send(command);

    if (response.result === undefined) {
      throw new Error("Received empty Gremlin response from Neptune");
    }

    return response.result;
  }

  private async getClients(): Promise<NeptuneDataClients> {
    if (!this.clientsPromise) {
      this.clientsPromise = this.createClients();
    }

    return this.clientsPromise;
  }

  private async createClients(): Promise<NeptuneDataClients> {
    const connection = await this.connectionResolver.resolve();

    return {
      writer: this.createDataClient(connection.writerEndpoint, connection),
      reader: this.createDataClient(connection.readerEndpoint, connection),
    };
  }

  private createDataClient(endpoint: string, connection: NeptuneConnection): NeptunedataClient {
    const url = this.buildNeptuneUrl(endpoint, connection.port);

    return new NeptunedataClient({
      region: this.region,
      endpoint: url,
    });
  }

  private buildNeptuneUrl(hostname: string, port: string): string {
    return `https://${hostname}:${port}`;
  }
}
