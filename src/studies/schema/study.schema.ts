import { z } from "@hono/zod-openapi";

const StudyParamsSchema = z.object({
  id: z
    .string()
    .min(1)
    .openapi({
      param: { name: "id", in: "path" },
      example: "study-123",
    }),
});

const StudyNotFoundSchema = z
  .object({
    error: z.string().openapi({ example: "Study not found" }),
  })
  .openapi("StudyNotFound");

const StudyResponseSchema = z
  .object({
    id: z.string().openapi({ example: "study-123" }),
    extensionAttributes: z.array(z.record(z.string(), z.unknown())).optional().default([]),
    instanceType: z.string().openapi({ example: "Study" }),
    name: z.string().openapi({ example: "ABC-12-TEST" }),
    description: z.string().openapi({ example: "Testing SDR in Dev" }),
    label: z.string().openapi({ example: "This is the trial title" }),
    versions: z.array(z.any()),
  })
  .openapi("StudyResponse");

const TrialSummarySchema = z
  .object({
    id: z.string().openapi({ example: "study-123" }),
    instanceType: z.string().optional().openapi({ example: "Study" }),
    name: z.string().openapi({ example: "ABC-12-TEST" }),
    description: z.string().openapi({ example: "Testing SDR in Dev" }),
    label: z.string().openapi({ example: "This is the trial title" }),
    createdAt: z.string().openapi({ example: "2025-12-12T07:54:02.156Z" }),
    updatedAt: z.string().openapi({ example: "2025-12-12T07:54:02.156Z" }),
    systemName: z.string().openapi({ example: "CDISC USDM E2J" }),
    systemVersion: z.string().openapi({ example: "0.62.0" }),
    usdmVersion: z.string().openapi({ example: "4.0.0" }),
    studyId: z.union([z.string(), z.array(z.string())]).openapi({
      example: "12d5899a-e9c6-4513-904a-de41970a1663",
    }),
    versionIdentifier: z.string().optional().openapi({ example: "1.2.3" }),
    designType: z.string().optional().openapi({ example: "InterventionalStudyDesign" }),
  })
  .openapi("TrialSummary");

export { StudyParamsSchema, StudyNotFoundSchema, StudyResponseSchema, TrialSummarySchema };

export type TrialSummary = z.infer<typeof TrialSummarySchema>;
