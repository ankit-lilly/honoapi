import { NeptuneQueryClient } from "../db/neptune/neptuneClient.js";
import { NeptuneStudyRepository, type StudyRepository } from "../studies/index.js";

export interface AppDependencies {
  studyRepository: StudyRepository;
}

export function createDependencies(): AppDependencies {
  const neptuneClient = NeptuneQueryClient.fromEnv();
  const studyRepository = new NeptuneStudyRepository(neptuneClient);
  return {
    studyRepository,
  };
}
