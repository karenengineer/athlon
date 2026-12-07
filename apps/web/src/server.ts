import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from "@angular/ssr/node";
import express from "express";
import { join } from "node:path";
import { adminRobotsMiddleware } from "./admin-robots.middleware";
import { withAnalyticsMeta } from "./analytics-meta";
import { createSeoCrawlerMiddleware } from "./seo-crawler.middleware";
import { setStaticHeaders } from "./static-headers";

const browserDistFolder = join(import.meta.dirname, "../browser");

const app = express();
// Production web has no published port: Caddy is its public request boundary.
// Caddy replaces these three headers (ignoring incoming spoofed values). Do not
// trust arbitrary forwarded ports/prefixes or disable Angular's host validation.
const angularApp = new AngularNodeAppEngine({
  trustProxyHeaders: [
    "x-forwarded-host",
    "x-forwarded-proto",
    "x-forwarded-for",
  ],
});
app.use(adminRobotsMiddleware);
app.use(createSeoCrawlerMiddleware());

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: "1y",
    index: false,
    redirect: false,
    setHeaders: setStaticHeaders,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
const addAnalyticsMeta = withAnalyticsMeta();
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then(async (response) =>
      response
        ? writeResponseToNodeResponse(await addAnalyticsMeta(response), res)
        : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env["pm_id"]) {
  const port = process.env["PORT"] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
