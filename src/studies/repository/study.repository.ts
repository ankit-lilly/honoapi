import type { StudyData, TrialSummary } from "../schema/index.js";

export interface StudyRepository {
  findById(studyId: string): Promise<StudyData | null>;
  listTrials(): Promise<TrialSummary[]>;
}
