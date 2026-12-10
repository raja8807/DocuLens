import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.frontendUrl,
  }),
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "DocuLens API is running",
  });
});

app.listen(env.port, () => {
  console.log(`DocuLens API running on port ${env.port}`);
});
