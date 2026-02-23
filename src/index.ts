import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const app = createApp();
const port = Number(process.env.PORT ?? 3000);

serve({
  fetch: app.fetch,
  port,
});

console.log(`sdrAPI is running on http://localhost:${port}`);
console.log(`OpenAPI JSON: http://localhost:${port}/doc`);
console.log(`Scalar UI: http://localhost:${port}/scalar`);

export default app;
