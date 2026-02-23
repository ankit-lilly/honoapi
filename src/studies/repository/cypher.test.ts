import test from "node:test";
import assert from "node:assert";
import { buildStudyTreeQuery, buildTrialListQuery } from "./cypher.ts";

test("should return correct trial list query", () => {
  const query = buildTrialListQuery();
  assert(
    query,
    `MATCH (s:Study)
OPTIONAL MATCH (s)-[:has_latest_version]->(latest:StudyVersion)
OPTIONAL MATCH (latest)-[:has_design]->(d)
RETURN s AS study, labels(s) AS studyLabels, latest.versionIdentifier AS versionIdentifier, labels(d) AS designLabels, d.instanceType AS designInstanceType`,
  );
});

test("should return studytree query", () => {
  const studyId = "123";
  const expectedQuery = `MATCH (s:Study { id: ${studyId} })
OPTIONAL MATCH (s)-[:has_latest_version]->(v:StudyVersion)
OPTIONAL MATCH (v)-[this0*0..8]->(a)-[r]->(b)
RETURN s AS root, labels(s) AS rootLabels, v AS latest, labels(v) AS latestLabels, a AS parent, labels(a) AS parentLabels, type(r) AS relType, b AS child, labels(b) AS childLabels`;
  const actualQuery = buildStudyTreeQuery(studyId);
  assert(expectedQuery, actualQuery);
});
