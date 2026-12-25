import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { asyncHandler } from "../../common/utils/AsyncHandler.js";
import { validate } from "../../common/middlewares/validate.js";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { authorize } from "../../common/middlewares/authorize.js";
import { addContactsSchema, contactIdParamsSchema } from "./emergency-contacts.schemas.js";
import * as controller from "./medical-profile.controller.js";
import {
  addAllergySchema,
  addConditionSchema,
  addMedicationSchema,
  idParamsSchema,
  updateProfileSchema,
} from "./medical-profile.schemas.js";
import * as items from "./profile-items.controller.js";
import { updateContactSchema } from "./emergency-contacts.schemas.js";

export const medicalProfileRoutes = Router();

medicalProfileRoutes.use(authenticate, authorize(Role.GENERAL_USER));

medicalProfileRoutes.get("/me", asyncHandler(controller.getMe));
medicalProfileRoutes.patch(
  "/me",
  validate({ body: updateProfileSchema }),
  asyncHandler(controller.updateMe),
);

medicalProfileRoutes.post("/me/allergies", validate({ body: addAllergySchema }), asyncHandler(items.addAllergy));
medicalProfileRoutes.delete("/me/allergies/:id", validate({ params: idParamsSchema }), asyncHandler(items.removeAllergy));

medicalProfileRoutes.post("/me/conditions", validate({ body: addConditionSchema }), asyncHandler(items.addCondition));
medicalProfileRoutes.delete("/me/conditions/:id", validate({ params: idParamsSchema }), asyncHandler(items.removeCondition));

medicalProfileRoutes.post("/me/medications", validate({ body: addMedicationSchema }), asyncHandler(items.addMedication));
medicalProfileRoutes.delete("/me/medications/:id", validate({ params: idParamsSchema }), asyncHandler(items.removeMedication));



medicalProfileRoutes.get("/me/emergency-contacts", asyncHandler(controller.listContacts));
medicalProfileRoutes.post(
  "/me/emergency-contacts",
  validate({ body: addContactsSchema }),
  asyncHandler(controller.addContacts),
);

medicalProfileRoutes.patch(
  "/me/emergency-contacts/:id",
  validate({ params: contactIdParamsSchema, body: updateContactSchema }),
  asyncHandler(controller.updateContact),
);

medicalProfileRoutes.delete(
  "/me/emergency-contacts/:id",
  validate({ params: contactIdParamsSchema }),
  asyncHandler(controller.deleteContact),
);