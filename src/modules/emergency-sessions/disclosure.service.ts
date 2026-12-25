import { DisclosureField, type Role } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";

// Anonymous scanners (bystanders) get a fixed minimal set
const ANONYMOUS_FIELDS: DisclosureField[] = [
  DisclosureField.BASIC_INFO,
  DisclosureField.EMERGENCY_CONTACTS,
];

export async function getAllowedFields(roles: Role[] | null): Promise<Set<DisclosureField>> {
  if (!roles) return new Set(ANONYMOUS_FIELDS);

  const rows = await prisma.roleDisclosurePolicy.findMany({
    where: { role: { in: roles }, canView: true },
    select: { field: true },
  });
  return new Set(rows.map((r) => r.field));
}