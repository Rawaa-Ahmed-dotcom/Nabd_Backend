import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { asyncHandler } from "../../common/utils/AsyncHandler.js";
import { validate } from "../../common/middlewares/validate.js";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { authorize } from "../../common/middlewares/authorize.js";
import { createTokenSchema, tokenIdParamsSchema } from "./emergency-tokens.schemas.js";
import * as controller from "./emergency-tokens.controller.js";

export const emergencyTokenRoutes = Router();

emergencyTokenRoutes.use(authenticate, authorize(Role.GENERAL_USER));

emergencyTokenRoutes.post(
  "/",
  validate({ body: createTokenSchema }),
  asyncHandler(controller.createToken),
);
emergencyTokenRoutes.get("/", asyncHandler(controller.listTokens));
emergencyTokenRoutes.delete(
  "/:id",
  validate({ params: tokenIdParamsSchema }),
  asyncHandler(controller.revokeToken),
);