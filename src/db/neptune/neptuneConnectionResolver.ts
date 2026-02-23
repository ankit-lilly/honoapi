import { GetSecretValueCommand, SecretsManagerClient } from "@aws-sdk/client-secrets-manager";

export const DEFAULT_REGION = "us-east-2";
export const DEFAULT_PORT = "8182";
export const DEFAULT_SECRET_NAME = "sdrneptunecreds";

export type NeptuneClientConfig = {
  region?: string;
  secretName?: string;
  secretRegion?: string;
  writerEndpoint?: string;
  readerEndpoint?: string;
  port?: string;
};

export type NeptuneConnection = {
  writerEndpoint: string;
  readerEndpoint: string;
  port: string;
};

type NeptuneSecretShape = {
  NP_ENDPOINT?: string;
  NP_READER_ENDPOINT?: string;
  NP_PORT?: string;
};

export class NeptuneConnectionResolver {
  private readonly secretName: string;
  private readonly secretRegion: string;
  private readonly configuredWriterEndpoint?: string;
  private readonly configuredReaderEndpoint?: string;
  private readonly configuredPort?: string;

  constructor(config: NeptuneClientConfig) {
    this.secretName = config.secretName ?? DEFAULT_SECRET_NAME;
    this.secretRegion = config.secretRegion ?? DEFAULT_REGION;
    this.configuredWriterEndpoint = config.writerEndpoint;
    this.configuredReaderEndpoint = config.readerEndpoint;
    this.configuredPort = config.port;
  }

  async resolve(): Promise<NeptuneConnection> {
    const configured = this.resolveFromConfiguredEndpoints();

    if (configured) {
      return configured;
    }

    const secret = await this.loadNeptuneSecret();

    if (!secret.NP_ENDPOINT) {
      throw new Error(`Secret ${this.secretName} is missing NP_ENDPOINT`);
    }

    return {
      writerEndpoint: secret.NP_ENDPOINT,
      readerEndpoint: secret.NP_READER_ENDPOINT ?? secret.NP_ENDPOINT,
      port: secret.NP_PORT ?? DEFAULT_PORT,
    };
  }

  private resolveFromConfiguredEndpoints(): NeptuneConnection | null {
    if (!this.configuredWriterEndpoint) {
      return null;
    }

    return {
      writerEndpoint: this.configuredWriterEndpoint,
      readerEndpoint: this.configuredReaderEndpoint ?? this.configuredWriterEndpoint,
      port: this.configuredPort ?? DEFAULT_PORT,
    };
  }

  private async loadNeptuneSecret(): Promise<NeptuneSecretShape> {
    const secretsClient = new SecretsManagerClient({
      region: this.secretRegion,
    });

    const command = new GetSecretValueCommand({
      SecretId: this.secretName,
    });

    const response = await secretsClient.send(command);

    if (!response.SecretString) {
      throw new Error(`Secret ${this.secretName} does not contain SecretString JSON`);
    }

    return JSON.parse(response.SecretString) as NeptuneSecretShape;
  }
}
