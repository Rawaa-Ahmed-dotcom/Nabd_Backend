import express from "express";
import { apiRoutes } from "./routes.js";
import { errorHandler, notFound } from "./common/middlewares/errorHandler.js";
import cors from "cors";

export const app = express();

app.use(express.json({ limit: "100kb" }));
app.use(cors());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1", apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;