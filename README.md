# SDR API

This repo includes two stacks. One is to deploy it via ECS/Fargate ( via internal ALB)  and other one is to deploy it via
lambda/API gateway

## Architecture diagram

```mermaid
flowchart TD
  Client[Client via VPN] -->|HTTPS| ALB[Internal ALB]
  ALB --> ECS[ECS Fargate Service]
  ECS --> App[Hono API]
  App --> Neptune[Amazon Neptune]
  App --> Secrets[Secrets Manager]
  App --> Logs[CloudWatch Logs]

  subgraph VPC[Existing VPC private subnets]
    ALB
    ECS
    Neptune
  end
```

## Architecture

- `src/studies`: study types, repository contract, repository implementation, query builder, service, and routes
- `src/db`: graph query clients (Neptune today, Gremlin-ready interface included)
- `src/di`: dependency wiring for runtime; easy to swap with test doubles

## Local run

```bash
npm install
# optional local override (otherwise reads Secrets Manager secret sdrneptunecreds in us-east-2)
# export NEPTUNE_WRITER_ENDPOINT=...
# export NEPTUNE_READER_ENDPOINT=...
# export NEPTUNE_PORT=8182
npm run dev
```

Server default: `http://localhost:3000`

## Endpoints

- OpenAPI JSON: `GET /doc`
- Scalar UI: `GET /scalar`
- Study tree: `GET /studies/{id}`
- Trials list: `GET /trials`

Example:

```bash
curl http://localhost:3000/studies/study-123
```

Example (trials list):

```bash
curl http://localhost:3000/trials
```

Sample response shape (trials list):

```json
[
  {
    "id": "QU8-US-AKBZ",
    "instanceType": "Study",
    "name": "QU8-US-AKBZ",
    "label": "BRIGHT-AIR: COPD Real-World Registry",
    "description": "Prospective registry quantifying COPD exacerbations and biomarker changes.",
    "createdAt": "2025-11-27T16:14:23.447Z",
    "updatedAt": "2025-11-27T16:14:23.447Z",
    "systemName": "CDISC USDM E2J",
    "systemVersion": "0.62.0",
    "usdmVersion": "4.0.0",
    "studyId": "f3b6d747-b88c-4b35-8900-81883e018ff3",
    "versionIdentifier": "1.0.0",
    "designType": "ObservationalStudyDesign"
  }
]
```

## AWS ECS deployment with CDK

This repo includes CDK infrastructure in `infra/` that deploys:
- Existing VPC + ECS Cluster
- Private Fargate Service (1 task) behind an internal ALB
- Docker image built from this app (`Dockerfile`)

### Deploy

```bash
# app deps
npm install

# infra deps
cd infra
npm install

# first time only (per account/region)
npx cdk bootstrap

# deploy
npm run deploy
```

After deploy, CDK outputs:
- `InternalAlbUrl` (internal API base URL)
- `InternalScalarUrl` (internal Scalar docs URL)

### Internal ALB access

This stack uses an internal ALB, reachable only through VPN/internal network routing.
By default, these context values are in `infra/cdk.json`:

- `vpcId`
- `taskSharedSecurityGroupId`
- `neptuneSecretName`
- `neptuneSecretRegion`

By default, ECS reads Neptune connection info from Secrets Manager secret `sdrneptunecreds` in `us-east-2`.
Override with CDK context if needed:

```bash
cd infra
npm run deploy -- -c neptuneSecretName=my-secret -c neptuneSecretRegion=us-east-2
```

### Destroy

```bash
cd infra
npm run destroy
```

