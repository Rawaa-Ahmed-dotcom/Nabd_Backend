import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { asyncHandler } from "../../common/utils/AsyncHandler.js";
import { validate } from "../../common/middlewares/validate.js";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { authorize } from "../../common/middlewares/authorize.js";
import { requestIdParamsSchema, respondSchema } from "./hospital-routing.schemas.js";
import * as controller from "./hospital-routing.controller.js";

export const hospitalRoutingRoutes = Router();

hospitalRoutingRoutes.use(authenticate, authorize(Role.HOSPITAL_STAFF));

hospitalRoutingRoutes.get("/requests/pending", asyncHandler(controller.listPending));
hospitalRoutingRoutes.post(
  "/requests/:id/respond",
  validate({ params: requestIdParamsSchema, body: respondSchema }),
  asyncHandler(controller.respond),
);
