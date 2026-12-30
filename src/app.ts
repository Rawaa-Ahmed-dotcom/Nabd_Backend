import express from "express";
import cors from "cors";
import helmet from "helmet";
import { apiRoutes } from "./routes.js";
import { errorHandler, notFound } from "./common/middlewares/errorHandler.js";

export const app = express();

app.set("trust proxy", 1);

app.use(helmet());


const allowedOrigins = (process.env.CORS_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined));

app.use(express.json({ limit: "100kb" }));

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1", apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;