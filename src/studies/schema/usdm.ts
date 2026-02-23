import { z } from "@hono/zod-openapi";

const BaseObject = z.object({
  id: z.string(),
  extensionAttributes: z.array(z.record(z.string(), z.unknown())).default([]).optional(),
  instanceType: z.string(),
});

const Code = BaseObject.extend({
  code: z.string(),
  codeSystem: z.string(),
  codeSystemVersion: z.string(),
  decode: z.string(),
}).openapi("Code");

const AliasCode = BaseObject.extend({
  standardCode: Code,
  standardCodeAliases: z.array(z.unknown()).default([]),
}).openapi("AliasCode");

const Address = BaseObject.extend({
  text: z.string(),
  lines: z.array(z.string()),
  city: z.string(),
  district: z.string(),
  state: z.string(),
  postalCode: z.string(),
  country: Code,
}).openapi("Address");

const StudyIdentifier = BaseObject.extend({
  text: z.string(),
  scopeId: z.string(),
}).openapi("StudyIdentifier");

const StudyTitle = BaseObject.extend({
  text: z.string(),
  type: Code,
}).openapi("StudyTitle");

const Organization = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  type: Code,
  identifierScheme: z.string(),
  identifier: z.string(),
  legalAddress: Address,
  managedSites: z.array(z.unknown()).default([]),
}).openapi("Organization");

const ResponseCode = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  isEnabled: z.boolean(),
  code: Code,
}).openapi("ResponseCode");

const CommentAnnotation = BaseObject.extend({
  text: z.string(),
  codes: z.array(Code).default([]),
}).openapi("CommentAnnotation");

const BiomedicalConceptProperty = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  isRequired: z.boolean(),
  isEnabled: z.boolean(),
  datatype: z.string(),
  code: AliasCode.partial().optional(),
  notes: z.array(CommentAnnotation).default([]),
  responseCodes: z.array(ResponseCode).default([]),
}).openapi("BiomedicalConceptProperty");

const BiomedicalConcept: z.ZodTypeAny = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  reference: z.string(),
  code: AliasCode.partial().optional(),
  notes: z.array(CommentAnnotation).default([]),
  synonyms: z.array(z.string()).default([]),
  properties: z.array(BiomedicalConceptProperty).default([]),
}).openapi("BiomedicalConcept");

const BiomedicalConceptCategory: z.ZodTypeAny = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  description: z.string().default("").optional(),
  code: AliasCode.partial().optional(),
  notes: z.array(CommentAnnotation).default([]),
  members: z.array(z.string()).default([]),
  children: z.array(z.lazy(() => BiomedicalConceptCategory)).default([]),
}).openapi("BiomedicalConceptCategory");

const StudyRole = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  description: z.string().default("").optional(),
  code: Code,
  notes: z.array(CommentAnnotation).default([]),
}).openapi("StudyRole");

const StudyRoleRelationship = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  description: z.string().default("").optional(),
  code: Code,
  notes: z.array(CommentAnnotation).default([]),
  biomedicalConceptIds: z.array(z.string()).default([]),
  bcCategoryIds: z.array(z.string()).default([]),
  scheduledActivityInstanceIds: z.array(z.string()).default([]),
}).openapi("StudyRoleRelationship");

const Indication = BaseObject.extend({
  name: z.string(),
  label: z.string().default("").optional(),
  description: z.string().default("").optional(),
  codes: z.array(Code),
  isRareDisease: z.boolean(),
  notes: z.array(CommentAnnotation).default([]),
}).openapi("Indication");

const Encounter = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  type: Code,
  previousId: z.string().nullable(),
  nextId: z.string().nullable(),
  scheduledAtId: z.string().nullable(),
  environmentalSettings: z.array(Code),
  epochId: z.string(),
  contactModes: z.array(Code),
  notes: z.array(CommentAnnotation).default([]),
}).openapi("Encounter");

const Activity = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  previousId: z.string().nullable(),
  nextId: z.string().nullable(),
  childIds: z.array(z.string()).default([]),
  biomedicalConceptIds: z.array(z.string()).default([]),
  bcCategoryIds: z.array(z.string()).default([]),
  timelineId: z.string().nullable(),
  notes: z.array(CommentAnnotation).default([]),
}).openapi("Activity");

const StudyEpoch = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  type: Code.partial().default({}),
  previousId: z.string().nullable(),
  nextId: z.string().nullable(),
  notes: z.array(CommentAnnotation).default([]),
}).openapi("StudyEpoch");

const ScheduleTimelineExit = BaseObject.openapi("ScheduleTimelineExit");

const Timing = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  type: Code.nullable(),
  value: z.string(),
  valueLabel: z.string(),
  relativeToFrom: Code.nullable(),
  relativeFromScheduledInstanceId: z.string(),
  relativeToScheduledInstanceId: z.string().nullable(),
  windowLower: z.string().nullable(),
  windowUpper: z.string().nullable(),
  windowLabel: z.string().nullable(),
}).openapi("Timing");

const ScheduledActivityInstance = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  defaultConditionId: z.string().nullable(),
  epochId: z.string(),
  timelineId: z.string().nullable(),
  timelineExitId: z.string().nullable(),
  activityIds: z.array(z.string()),
  encounterId: z.string(),
}).openapi("ScheduledActivityInstance");

const ScheduleTimeline = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  mainTimeline: z.boolean(),
  entryCondition: z.string().nullable().optional(),
  entryId: z.string().nullable(),
  exits: z.array(ScheduleTimelineExit),
  timings: z.array(Timing),
  instances: z.array(ScheduledActivityInstance),
  studyRoleRelationships: z.array(z.lazy(() => StudyRoleRelationship)).default([]),
  plannedDuration: z.string().nullable(),
}).openapi("ScheduleTimeline");

const InterventionalStudyDesign = BaseObject.extend({
  instanceType: z.literal("InterventionalStudyDesign").default("InterventionalStudyDesign"),
  name: z.string(),
  label: z.string(),
  description: z.string().optional().default(""),
  studyType: Code,
  studyPhase: AliasCode,
  therapeuticAreas: z.array(Code),
  rationale: z.string().default("").optional(),
  compound: z.string().default("").optional(),
  encounters: z.array(Encounter),
  activities: z.array(Activity),
  epochs: z.array(StudyEpoch),
  indications: z.array(Indication),
  scheduleTimelines: z.array(ScheduleTimeline),
  notes: z.array(CommentAnnotation).default([]),
  intentTypes: z.array(Code),
}).openapi("InterventionalStudyDesign");

const ObservationalStudyDesign = BaseObject.extend({
  instanceType: z.literal("ObservationalStudyDesign").default("ObservationalStudyDesign"),
  name: z.string(),
  label: z.string(),
  description: z.string().optional().default(""),
  studyType: Code,
  studyPhase: AliasCode,
  therapeuticAreas: z.array(Code),
  rationale: z.string().default("").optional(),
  compound: z.string().default("").optional(),
  encounters: z.array(Encounter),
  activities: z.array(Activity),
  epochs: z.array(StudyEpoch),
  indications: z.array(Indication),
  scheduleTimelines: z.array(ScheduleTimeline),
  notes: z.array(CommentAnnotation).default([]),
  subTypes: z.array(Code).default([]),
  model: Code.nullable(),
}).openapi("ObservationalStudyDesign");

const StudyDesign = z
  .union([InterventionalStudyDesign, ObservationalStudyDesign])
  .openapi("StudyDesign");

const Condition = BaseObject.extend({
  name: z.string(),
  label: z.string(),
  description: z.string(),
  text: z.string(),
  dictionaryId: z.string().nullable(),
  notes: z.array(CommentAnnotation).default([]),
  contextIds: z.array(z.string()),
  appliesToIds: z.array(z.string()),
}).openapi("Condition");

const SourceVersion = z
  .object({
    id: z.string(),
    createdBy: z.string(),
    openLabel: z.boolean(),
    authorId: z.string().email(),
    sentBy: z.string(),
    sentAt: z.string(),
    sourceName: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
    collaborators: z.array(z.string().email()),
    updatedBy: z.string().optional(),
  })
  .openapi("SourceVersion");

const StudyVersion = BaseObject.extend({
  versionIdentifier: z.string(),
  rationale: z.string(),
  sourceVersion: SourceVersion.required(),
  studyIdentifiers: z.array(StudyIdentifier),
  studyDesigns: z.array(StudyDesign),
  titles: z.array(StudyTitle),
  organizations: z.array(Organization),
  conditions: z.array(Condition),
  notes: z.array(CommentAnnotation).default([]),
  bcCategories: z.array(BiomedicalConceptCategory).default([]),
  biomedicalConcepts: z.array(BiomedicalConcept).default([]),
  roles: z.array(StudyRole).default([]),
}).openapi("StudyVersion");

const Study = BaseObject.extend({
  name: z.string(),
  description: z.string().optional().default(""),
  label: z.string(),
  versions: z.array(StudyVersion),
}).openapi("Study");

const USDMSchema = z
  .object({
    study: Study,
    usdmVersion: z.string(),
    systemName: z.string(),
    systemVersion: z.string(),
  })
  .openapi("USDM");

export {
  BaseObject,
  Code,
  AliasCode,
  Address,
  StudyIdentifier,
  StudyTitle,
  Organization,
  ResponseCode,
  CommentAnnotation,
  BiomedicalConceptProperty,
  BiomedicalConcept,
  BiomedicalConceptCategory,
  StudyRole,
  StudyRoleRelationship,
  Indication,
  Encounter,
  Activity,
  StudyEpoch,
  ScheduleTimelineExit,
  Timing,
  ScheduledActivityInstance,
  ScheduleTimeline,
  InterventionalStudyDesign,
  ObservationalStudyDesign,
  StudyDesign,
  Condition,
  StudyVersion,
  Study,
  SourceVersion,
  USDMSchema,
};

export const StudySchema = Study;

export type StudyData = z.infer<typeof StudySchema>;
