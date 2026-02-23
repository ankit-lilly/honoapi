export type GraphSchema = Record<
  string,
  Record<string, { edgeLabel: string | string[]; childLabel?: string }>
>;

export const graphSchema: GraphSchema = {
  Study: {
    versions: { edgeLabel: ["has_version", "has_latest_version"], childLabel: "StudyVersion" },
  },
  StudyVersion: {
    studyIdentifiers: { edgeLabel: "has_identifier", childLabel: "StudyIdentifier" },
    studyDesigns: { edgeLabel: "has_design", childLabel: "StudyDesign" },
    titles: { edgeLabel: "has_title", childLabel: "StudyTitle" },
    organizations: { edgeLabel: "has_organization", childLabel: "Organization" },
    conditions: { edgeLabel: "has_condition", childLabel: "Condition" },
    sourceVersion: { edgeLabel: "has_source_version", childLabel: "USDMSource" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
    bcCategories: {
      edgeLabel: "has_biomedical_category",
      childLabel: "BiomedicalConceptCategory",
    },
    biomedicalConcepts: { edgeLabel: "has_biomedical_concept", childLabel: "BiomedicalConcept" },
    roles: { edgeLabel: "has_role", childLabel: "StudyRole" },
  },
  USDMSource: {
    collaborators: { edgeLabel: "has_collaborator", childLabel: "Collaborator" },
  },
  Collaborator: {},
  StudyIdentifier: {},
  StudyDesign: {
    studyType: { edgeLabel: "has_study_type", childLabel: "Code" },
    studyPhase: { edgeLabel: "has_phase", childLabel: "AliasCode" },
    encounters: { edgeLabel: "has_encounter", childLabel: "Encounter" },
    activities: { edgeLabel: "has_activity", childLabel: "Activity" },
    epochs: { edgeLabel: "has_epoch", childLabel: "StudyEpoch" },
    scheduleTimelines: { edgeLabel: "has_timeline", childLabel: "ScheduleTimeline" },
    intentTypes: { edgeLabel: "has_intent_type", childLabel: "Code" },
    subTypes: { edgeLabel: "has_sub_type", childLabel: "Code" },
    model: { edgeLabel: "has_model", childLabel: "Code" },
    therapeuticAreas: { edgeLabel: "has_therapeutic_area", childLabel: "TherapeuticArea" },
    indications: { edgeLabel: "has_indication", childLabel: "Indication" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  StudyTitle: {
    type: { edgeLabel: "has_type", childLabel: "Code" },
  },
  Organization: {
    type: { edgeLabel: "has_type", childLabel: "Code" },
    legalAddress: { edgeLabel: "has_address", childLabel: "Address" },
  },
  StudyRole: {
    code: { edgeLabel: "has_code", childLabel: "Code" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  Address: {
    country: { edgeLabel: "located_in", childLabel: "Code" },
  },
  Encounter: {
    type: { edgeLabel: "has_type", childLabel: "Code" },
    environmentalSettings: { edgeLabel: "has_setting", childLabel: "Code" },
    contactModes: { edgeLabel: "has_contact_mode", childLabel: "Code" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  Activity: {
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  StudyEpoch: {
    type: { edgeLabel: "has_type", childLabel: "Code" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  ScheduleTimeline: {
    exits: { edgeLabel: "has_exit", childLabel: "ScheduleTimelineExit" },
    timings: { edgeLabel: "has_timing", childLabel: "Timing" },
    instances: { edgeLabel: "has_instance", childLabel: "ScheduledActivityInstance" },
    studyRoleRelationships: {
      edgeLabel: "has_role_relationship",
      childLabel: "StudyRoleRelationship",
    },
  },
  Timing: {
    type: { edgeLabel: "has_type", childLabel: "Code" },
    relativeToFrom: { edgeLabel: "has_relative_type", childLabel: "Code" },
  },
  ScheduledActivityInstance: {},
  AliasCode: {
    standardCode: { edgeLabel: "has_standard_code", childLabel: "Code" },
  },
  Condition: {
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  Code: {
    extensionAttributes: { edgeLabel: "has_extension_attribute", childLabel: "ExtensionAttribute" },
  },
  Indication: {
    codes: { edgeLabel: "has_code", childLabel: "Code" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  ScheduleTimelineExit: {},
  BiomedicalConceptCategory: {
    code: { edgeLabel: "has_code", childLabel: "AliasCode" },
    members: { edgeLabel: "has_member", childLabel: "BiomedicalConcept" },
    children: {
      edgeLabel: "has_child_category",
      childLabel: "BiomedicalConceptCategory",
    },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  BiomedicalConcept: {
    code: { edgeLabel: "has_code", childLabel: "AliasCode" },
    properties: { edgeLabel: "has_property", childLabel: "BiomedicalConceptProperty" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  BiomedicalConceptProperty: {
    code: { edgeLabel: "has_code", childLabel: "AliasCode" },
    responseCodes: { edgeLabel: "has_response_code", childLabel: "ResponseCode" },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
  ResponseCode: {
    code: { edgeLabel: "has_code", childLabel: "Code" },
  },
  Note: {
    codes: { edgeLabel: "has_code", childLabel: "Code" },
  },
  StudyRoleRelationship: {
    code: { edgeLabel: "has_code", childLabel: "Code" },
    biomedicalConceptIds: {
      edgeLabel: "has_biomedical_concept",
      childLabel: "BiomedicalConcept",
    },
    bcCategoryIds: {
      edgeLabel: "has_biomedical_category",
      childLabel: "BiomedicalConceptCategory",
    },
    scheduledActivityInstanceIds: {
      edgeLabel: "targets_instance",
      childLabel: "ScheduledActivityInstance",
    },
    notes: { edgeLabel: "has_note", childLabel: "Note" },
  },
};

export const idOnlyFields = new Set([
  "biomedicalConceptIds",
  "bcCategoryIds",
  "scheduledActivityInstanceIds",
  "members",
]);

export const singularFields = new Set([
  "sourceVersion",
  "studyType",
  "studyPhase",
  "model",
  "type",
  "standardCode",
  "legalAddress",
  "country",
  "relativeToFrom",
  "code",
]);

export function collectEdgeLabels(schema: GraphSchema): string[] {
  const labels = new Set<string>();

  for (const node of Object.values(schema)) {
    for (const rel of Object.values(node)) {
      const edgeLabels = Array.isArray(rel.edgeLabel) ? rel.edgeLabel : [rel.edgeLabel];
      for (const edgeLabel of edgeLabels) {
        labels.add(edgeLabel);
      }
    }
  }

  return [...labels];
}

export function pickSchemaLabel(labels: string[]): string {
  for (const label of labels) {
    if (graphSchema[label]) {
      return label;
    }
  }

  return labels[0] ?? "Unknown";
}
