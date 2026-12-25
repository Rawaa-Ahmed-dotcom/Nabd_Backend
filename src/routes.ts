import { Router } from "express";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { catalogRoutes } from "./modules/catalogs/catalogs.routes.js";
import { medicalProfileRoutes } from "./modules/medical-profile/medical-profile.routes.js";
import { emergencyTokenRoutes } from "./modules/emergency-tokens/emergency-tokens.routes.js";
import { emergencySessionRoutes } from "./modules/emergency-sessions/emergency-sessions.routes.js";
import { hospitalRoutingRoutes } from "./modules/hospital-routing/hospital-routing.routes.js";
import { auditRoutes } from "./modules/audit/audit.routes.js";



export const apiRoutes = Router();

apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/catalogs", catalogRoutes);
apiRoutes.use("/medical-profile", medicalProfileRoutes);
apiRoutes.use("/emergency-tokens", emergencyTokenRoutes);
apiRoutes.use("/emergency-sessions", emergencySessionRoutes);
apiRoutes.use("/hospital-requests", hospitalRoutingRoutes);
apiRoutes.use("/audit-logs", auditRoutes);
