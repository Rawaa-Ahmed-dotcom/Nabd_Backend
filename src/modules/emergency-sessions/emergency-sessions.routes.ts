import { Router } from "express";
import { asyncHandler } from "../../common/utils/AsyncHandler.js";
import { validate } from "../../common/middlewares/validate.js";
import { optionalAuthenticate } from "../../common/middlewares/authenticate.js";
import { scanLimiter } from "../../common/middlewares/rateLimiter.js";
import { scanSchema , sosSchema} from "./emergency-sessions.schemas.js";
import * as controller from "./emergency-sessions.controller.js";
import { Role } from "../../generated/prisma/client.js";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { authorize } from "../../common/middlewares/authorize.js";

export const emergencySessionRoutes = Router();

emergencySessionRoutes.post(
  "/scan",
  scanLimiter,
  optionalAuthenticate,
  validate({ body: scanSchema }),
  asyncHandler(controller.scan),
);



emergencySessionRoutes.post(
  "/sos",
  authenticate,
  authorize(Role.GENERAL_USER),
  validate({ body: sosSchema }),
  asyncHandler(controller.sos),
);