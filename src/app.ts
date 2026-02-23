import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { Scalar } from "@scalar/hono-api-reference";
import { createDependencies, type AppDependencies } from "./di/container.js";
import { registerStudyRoutes } from "./studies/routes.js";

export function createApp(deps: AppDependencies = createDependencies()): OpenAPIHono {
  const app = new OpenAPIHono();

  registerStudyRoutes(app, deps.studyRepository);

  app.doc("/doc", {
    openapi: "3.0.0",
    info: {
      version: "1.0.0",
      title: "sdrAPI",
    },
  });

  app.get(
    "/scalar",
    Scalar({
      url: "/doc",
      pageTitle: "sdrAPI Reference",
      theme: "default",
    }),
  );

  app.get("/swagger", swaggerUI({ url: "/doc" }));

  return app;
}
