import Cypher from "@neo4j/cypher-builder";

const MAX_DEPTH = 8;

export function buildStudyTreeQuery(studyId: string): string {
  const s = new Cypher.NamedNode("s");
  const v = new Cypher.NamedNode("v");
  const a = new Cypher.NamedNode("a");
  const b = new Cypher.NamedNode("b");
  const relPath = new Cypher.Relationship();
  const r = new Cypher.NamedRelationship("r");

  const match = new Cypher.Match(
    new Cypher.Pattern(s, {
      labels: ["Study"],
      properties: {
        id: new Cypher.Literal(studyId),
      },
    }),
  );

  const matchLatest = new Cypher.OptionalMatch(
    new Cypher.Pattern(s).related({ type: "has_latest_version" }).to(v, {
      labels: ["StudyVersion"],
    }),
  );

  const optional = new Cypher.OptionalMatch(
    new Cypher.Pattern(v)
      .related(relPath, { length: { min: 0, max: MAX_DEPTH } })
      .to(a)
      .related(r)
      .to(b),
  );

  const returnClause = new Cypher.Return(
    [s, "root"],
    [Cypher.labels(s), "rootLabels"],
    [v, "latest"],
    [Cypher.labels(v), "latestLabels"],
    [a, "parent"],
    [Cypher.labels(a), "parentLabels"],
    [Cypher.type(r), "relType"],
    [b, "child"],
    [Cypher.labels(b), "childLabels"],
  );

  const clause = Cypher.utils.concat(match, matchLatest, optional, returnClause);
  const { cypher } = clause.build();
  return cypher;
}

export function buildTrialListQuery(): string {
  const s = new Cypher.NamedNode("s");
  const latest = new Cypher.NamedNode("latest");
  const d = new Cypher.NamedNode("d");

  const matchStudy = new Cypher.Match(new Cypher.Pattern(s, { labels: ["Study"] }));
  const matchLatest = new Cypher.OptionalMatch(
    new Cypher.Pattern(s)
      .related({ type: "has_latest_version" })
      .to(latest, { labels: ["StudyVersion"] }),
  );
  const matchDesign = new Cypher.OptionalMatch(
    new Cypher.Pattern(latest).related({ type: "has_design" }).to(d),
  );

  const returnClause = new Cypher.Return(
    [s, "study"],
    [Cypher.labels(s), "studyLabels"],
    [latest.property("versionIdentifier"), "versionIdentifier"],
    [Cypher.labels(d), "designLabels"],
    [d.property("instanceType"), "designInstanceType"],
  );

  const clause = Cypher.utils.concat(matchStudy, matchLatest, matchDesign, returnClause);
  const { cypher } = clause.build();
  return cypher;
}
