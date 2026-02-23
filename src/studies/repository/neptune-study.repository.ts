import type { CypherQueryClient } from "../../db/query-client.js";
import type { StudyData, TrialSummary } from "../schema/index.js";
import type { StudyRepository } from "./study.repository.js";
import { graphSchema, idOnlyFields, pickSchemaLabel, singularFields } from "../schema/graph.js";
import { buildStudyTreeQuery, buildTrialListQuery } from "./cypher.js";

type NeptuneRow = Record<string, unknown>;

type GraphNode = {
  id: string;
  labels: string[];
  props: Record<string, unknown>;
};

type GraphEdge = {
  fromId: string;
  relType: string;
  toId: string;
  toLabels: string[];
};

export class NeptuneStudyRepository implements StudyRepository {
  constructor(private readonly cypherClient: CypherQueryClient) {}

  async findById(studyId: string): Promise<StudyData | null> {
    const query = buildStudyTreeQuery(studyId);
    const rows = await this.cypherClient.executeCypher(query, { mode: "read" });

    if (!rows.length) {
      return null;
    }

    return mapRowsToStudy(rows, studyId);
  }

  async listTrials(): Promise<TrialSummary[]> {
    const query = buildTrialListQuery();
    const rows = await this.cypherClient.executeCypher(query, { mode: "read" });
    return mapRowsToTrials(rows);
  }
}

function mapRowsToStudy(rows: unknown[], studyId: string): StudyData | null {
  const nodesById = new Map<string, GraphNode>();
  const edgesByFrom = new Map<string, GraphEdge[]>();
  let rootNode: GraphNode | null = null;
  let latestNode: GraphNode | null = null;

  for (const row of rows) {
    if (!isObject(row)) {
      continue;
    }

    const root = parseNode(row.root, parseLabels(row.rootLabels));
    if (root) {
      upsertNode(nodesById, root);
      if (!rootNode) {
        rootNode = root;
      }
    }

    const latest = parseNode(row.latest, parseLabels(row.latestLabels));
    if (latest) {
      upsertNode(nodesById, latest);
      if (!latestNode) {
        latestNode = latest;
      }
    }

    const parent = parseNode(row.parent, parseLabels(row.parentLabels));
    const child = parseNode(row.child, parseLabels(row.childLabels));
    const relType = asString(row.relType);

    if (parent) {
      upsertNode(nodesById, parent);
    }

    if (child) {
      upsertNode(nodesById, child);
    }

    if (parent && child && relType) {
      const edge: GraphEdge = {
        fromId: parent.id,
        relType,
        toId: child.id,
        toLabels: child.labels,
      };

      const bucket = edgesByFrom.get(parent.id) ?? [];
      bucket.push(edge);
      edgesByFrom.set(parent.id, bucket);
    }
  }

  if (!rootNode) {
    rootNode = findRootByStudyId(nodesById, studyId);
  }

  if (!rootNode) {
    return null;
  }

  const cache = new Map<string, unknown>();
  const building = new Set<string>();

  const rootStudy = buildNode(rootNode.id, nodesById, edgesByFrom, cache, building) as StudyData;

  if (!latestNode) {
    return rootStudy;
  }

  const versionTree = buildNode(latestNode.id, nodesById, edgesByFrom, cache, building);
  const versions = versionTree ? [versionTree] : [];

  return {
    ...rootStudy,
    versions: versions as StudyData["versions"],
  };
}

function mapRowsToTrials(rows: unknown[]): TrialSummary[] {
  const trials: TrialSummary[] = [];

  for (const row of rows) {
    if (!isObject(row)) {
      continue;
    }

    const study = parseNode(row.study, parseLabels(row.studyLabels));
    if (!study) {
      continue;
    }

    const baseProps = { ...study.props };
    if (!baseProps.id) {
      baseProps.id = study.id;
    }

    if (!baseProps.instanceType && study.labels.length) {
      baseProps.instanceType = pickSchemaLabel(study.labels);
    }

    const designType = resolveDesignType(row.designInstanceType, row.designLabels);
    const versionIdentifier = asString(row.versionIdentifier);

    const summary = buildTrialSummary(baseProps, study);
    if (!summary) {
      continue;
    }

    trials.push({
      ...summary,
      versionIdentifier: versionIdentifier ?? undefined,
      designType: designType ?? undefined,
    });
  }

  return trials;
}

function buildTrialSummary(
  baseProps: Record<string, unknown>,
  study: GraphNode,
): TrialSummary | null {
  const id = asString(baseProps.id) ?? study.id;
  const instanceType =
    asString(baseProps.instanceType) ??
    (study.labels.length ? pickSchemaLabel(study.labels) : undefined);
  const name = asString(baseProps.name);
  const description = asString(baseProps.description);
  const label = asString(baseProps.label);
  const createdAt = asString(baseProps.createdAt);
  const updatedAt = asString(baseProps.updatedAt);
  const systemName = asString(baseProps.systemName);
  const systemVersion = asString(baseProps.systemVersion);
  const usdmVersion = asString(baseProps.usdmVersion);
  const studyId = normalizeStudyId(baseProps.studyId);

  if (
    !id ||
    !name ||
    description === null ||
    description === undefined ||
    !label ||
    !createdAt ||
    !updatedAt ||
    !systemName ||
    !systemVersion ||
    !usdmVersion ||
    !studyId
  ) {
    return null;
  }

  return {
    id,
    instanceType,
    name,
    description,
    label,
    createdAt,
    updatedAt,
    systemName,
    systemVersion,
    usdmVersion,
    studyId,
  };
}

function normalizeStudyId(value: unknown): string | string[] | null {
  const asSingle = asString(value);
  if (asSingle) {
    return asSingle;
  }

  if (!Array.isArray(value)) {
    return null;
  }

  const ids = value.map((item) => asString(item)).filter((item): item is string => !!item);
  return ids.length ? ids : null;
}

function resolveDesignType(designInstanceType: unknown, designLabels: unknown): string | undefined {
  const instanceType = asString(designInstanceType);
  if (instanceType) {
    return instanceType;
  }

  const labels = parseLabels(designLabels);
  const candidates = ["InterventionalStudyDesign", "ObservationalStudyDesign"];
  for (const label of labels) {
    if (candidates.includes(label)) {
      return label;
    }
  }

  return labels[0];
}

function buildNode(
  nodeId: string,
  nodesById: Map<string, GraphNode>,
  edgesByFrom: Map<string, GraphEdge[]>,
  cache: Map<string, unknown>,
  building: Set<string>,
): unknown {
  if (cache.has(nodeId)) {
    return cache.get(nodeId);
  }

  if (building.has(nodeId)) {
    return { id: nodeId };
  }

  const node = nodesById.get(nodeId);
  if (!node) {
    return { id: nodeId };
  }

  building.add(nodeId);

  const label = pickSchemaLabel(node.labels);
  const baseProps = { ...node.props };

  if (!baseProps.id) {
    baseProps.id = node.id;
  }

  if (!baseProps.instanceType && label !== "Unknown") {
    baseProps.instanceType = label;
  }

  const relations = graphSchema[label] ?? {};

  for (const [property, relation] of Object.entries(relations)) {
    const edges = edgesByFrom.get(nodeId) ?? [];
    const relationLabels = Array.isArray(relation.edgeLabel)
      ? relation.edgeLabel
      : [relation.edgeLabel];
    const matches = edges.filter((edge) => {
      if (!relationLabels.includes(edge.relType)) {
        return false;
      }

      if (!relation.childLabel) {
        return true;
      }

      const childLabel = pickSchemaLabel(edge.toLabels);
      return childLabel === relation.childLabel;
    });

    if (idOnlyFields.has(property)) {
      baseProps[property] = matches.map((edge) => {
        const child = nodesById.get(edge.toId);
        return (child?.props.id as string | undefined) ?? edge.toId;
      });
      continue;
    }

    if (singularFields.has(property)) {
      const match = matches[0];
      baseProps[property] = match
        ? buildNode(match.toId, nodesById, edgesByFrom, cache, building)
        : undefined;
      continue;
    }

    baseProps[property] = matches.map((edge) =>
      buildNode(edge.toId, nodesById, edgesByFrom, cache, building),
    );
  }

  for (const [property, relation] of Object.entries(relations)) {
    if (singularFields.has(property) || idOnlyFields.has(property)) {
      continue;
    }

    if (!baseProps[property]) {
      baseProps[property] = [];
    }

    if (relation.childLabel && Array.isArray(baseProps[property])) {
      baseProps[property] = baseProps[property].filter((child) => {
        if (!child || typeof child !== "object") {
          return false;
        }

        const instanceType = (child as { instanceType?: string }).instanceType;
        return instanceType ? instanceType === relation.childLabel : true;
      });
    }
  }

  building.delete(nodeId);
  cache.set(nodeId, baseProps);
  return baseProps;
}

function parseNode(value: unknown, labels: string[]): GraphNode | null {
  if (!isObject(value)) {
    return null;
  }

  const props: Record<string, unknown> = {};

  for (const [key, raw] of Object.entries(value)) {
    if (key === "~properties") {
      const unwrapped = unwrapNeptuneValue(raw);
      if (isObject(unwrapped)) {
        for (const [propKey, propValue] of Object.entries(unwrapped)) {
          props[propKey] = propValue;
        }
      }
      continue;
    }

    if (key.startsWith("~")) {
      continue;
    }

    props[key] = unwrapNeptuneValue(raw);
  }

  const rawId = unwrapNeptuneValue(value["~id"]) ?? props.id;

  if (!rawId) {
    return null;
  }

  const nodeId = String(rawId);
  const nodeLabels = labels.length > 0 ? labels : inferLabels(value);

  return {
    id: nodeId,
    labels: nodeLabels,
    props,
  };
}

function inferLabels(value: NeptuneRow): string[] {
  const label = value["~label"];

  if (typeof label === "string") {
    return [label];
  }

  if (Array.isArray(label)) {
    return label.filter((item) => typeof item === "string") as string[];
  }

  return [];
}

function upsertNode(nodesById: Map<string, GraphNode>, node: GraphNode): void {
  const existing = nodesById.get(node.id);

  if (!existing) {
    nodesById.set(node.id, node);
    return;
  }

  nodesById.set(node.id, {
    id: node.id,
    labels: existing.labels.length ? existing.labels : node.labels,
    props: { ...existing.props, ...node.props },
  });
}

function findRootByStudyId(nodesById: Map<string, GraphNode>, studyId: string): GraphNode | null {
  for (const node of nodesById.values()) {
    if (!node.labels.includes("Study")) {
      continue;
    }

    if (node.props.id === studyId) {
      return node;
    }
  }

  return null;
}

function parseLabels(value: unknown): string[] {
  const unwrapped = unwrapNeptuneValue(value);

  if (Array.isArray(unwrapped)) {
    return unwrapped.filter((item) => typeof item === "string") as string[];
  }

  if (typeof unwrapped === "string") {
    return [unwrapped];
  }

  return [];
}

function asString(value: unknown): string | undefined {
  const unwrapped = unwrapNeptuneValue(value);
  return typeof unwrapped === "string" ? unwrapped : undefined;
}

function unwrapNeptuneValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => unwrapNeptuneValue(item));
  }

  if (!isObject(value)) {
    return value;
  }

  if ("stringValue" in value && typeof value.stringValue === "string") {
    return value.stringValue;
  }

  if (
    "longValue" in value &&
    (typeof value.longValue === "number" || typeof value.longValue === "bigint")
  ) {
    return Number(value.longValue);
  }

  if ("doubleValue" in value && typeof value.doubleValue === "number") {
    return value.doubleValue;
  }

  if ("booleanValue" in value && typeof value.booleanValue === "boolean") {
    return value.booleanValue;
  }

  if ("listValue" in value && Array.isArray(value.listValue)) {
    return value.listValue.map((item) => unwrapNeptuneValue(item));
  }

  if ("mapValue" in value && isObject(value.mapValue)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value.mapValue)) {
      out[key] = unwrapNeptuneValue(entry);
    }
    return out;
  }

  return value;
}

function isObject(value: unknown): value is NeptuneRow {
  return typeof value === "object" && value !== null;
}
