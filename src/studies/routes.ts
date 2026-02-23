import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { StudyRepository } from "./repository/index.js";
import {
  StudyParamsSchema,
  StudyNotFoundSchema,
  StudyResponseSchema,
  TrialSummarySchema,
} from "./schema/index.js";

export function registerStudyRoutes(app: OpenAPIHono, studyRepository: StudyRepository): void {
  const getStudyRoute = createRoute({
    method: "get",
    path: "/studies/{id}",
    request: { params: StudyParamsSchema },
    responses: {
      200: {
        content: { "application/json": { schema: StudyResponseSchema } },
        description: "Retrieve a Study with full USDM graph",
      },
      404: {
        content: { "application/json": { schema: StudyNotFoundSchema } },
        description: "Study not found",
      },
    },
  });

  app.openapi(getStudyRoute, async (c) => {
    const { id } = c.req.valid("param");
    const study = await studyRepository.findById(id);

    if (!study) {
      return c.json({ error: "Study not found" }, 404);
    }

    const parsed = StudyResponseSchema.parse(study);
    return c.json(parsed, 200);
  });

  const listTrialsRoute = createRoute({
    method: "get",
    path: "/trials",
    responses: {
      200: {
        content: { "application/json": { schema: z.array(TrialSummarySchema) } },
        description: "List all trials with latest version identifier and design type",
      },
    },
  });

  app.openapi(listTrialsRoute, async (c) => {
    const trials = await studyRepository.listTrials();
    const parsed = z.array(TrialSummarySchema).parse(trials);
    return c.json(parsed, 200);
  });
}
