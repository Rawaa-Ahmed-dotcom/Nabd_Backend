import bcrypt from "bcrypt";
import { Role } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/AppError.js";
import { signAccessToken } from "./token.service.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";
import { assertCatalogIdsExist } from "../catalogs/catalogs.service.js";

const BCRYPT_ROUNDS = 12;

const userSelect = {
  id: true,
  fullName: true,
  email: true,
  roles: { select: { role: true } },
} as const;


const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "P2002";

export async function register(input: RegisterInput) {
  await assertCatalogIdsExist(input);
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    // One nested create = one atomic transaction
    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        passwordHash,
        phoneNumber: input.phoneNumber,
        roles: { create: { role: Role.GENERAL_USER } },
        medicalProfile: {
          create: {
            bloodGroup: input.bloodGroup,
            allergies: { create: input.allergyIds.map((id) => ({ allergyCatalogId: id })) },
            chronicConditions: {
              create: input.chronicConditionIds.map((id) => ({ conditionCatalogId: id })),
            },
            medications: {
              create: input.medicationIds.map((id) => ({ medicationCatalogId: id })),
            },
          },
        },
      },
      select: userSelect,
    });

    const roles = user.roles.map((r) => r.role);
    return {
      user: { id: user.id, fullName: user.fullName, email: user.email, roles },
      accessToken: signAccessToken(user.id, roles),
    };
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError(409, "Email or phone number is already registered");
    throw e;
  }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...userSelect, passwordHash: true },
  });

  const valid = user && (await bcrypt.compare(input.password, user.passwordHash));
  if (!user || !valid) throw new AppError(401, "Invalid email or password");

  const roles = user.roles.map((r) => r.role);
  return {
    user: { id: user.id, fullName: user.fullName, email: user.email, roles },
    accessToken: signAccessToken(user.id, roles),
  };
}