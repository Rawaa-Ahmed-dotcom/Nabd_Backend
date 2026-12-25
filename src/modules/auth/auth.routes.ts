import { Router } from "express";
import { asyncHandler } from "../../common/utils/AsyncHandler.js";
import { validate } from "../../common/middlewares/validate.js";
import { authLimiter } from "../../common/middlewares/rateLimiter.js";
import { loginSchema, registerSchema } from "./auth.schemas.js";
import * as controller from "./auth.controller.js";

export const authRoutes = Router();

authRoutes.use(authLimiter);
authRoutes.post("/register", validate({ body: registerSchema }), asyncHandler(controller.register));
authRoutes.post("/login", validate({ body: loginSchema }), asyncHandler(controller.login));