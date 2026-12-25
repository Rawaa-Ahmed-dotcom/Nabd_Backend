import { Router } from "express";
import { asyncHandler } from "../../common/utils/AsyncHandler.js";
import { validate } from "../../common/middlewares/validate.js";
import { catalogQuerySchema } from "./catalogs.schemas.js";
import * as controller from "./catalogs.controller.js";

export const catalogRoutes = Router();

const q = validate({ query: catalogQuerySchema });

catalogRoutes.get("/allergies", q, asyncHandler(controller.listAllergies));
catalogRoutes.get("/conditions", q, asyncHandler(controller.listConditions));
catalogRoutes.get("/medications", q, asyncHandler(controller.listMedications));