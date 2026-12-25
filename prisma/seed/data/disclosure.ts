import { Role, DisclosureField } from "../../../src/generated/prisma/client.js";

type Policy = { role: Role; field: DisclosureField; canView: boolean };

const F = DisclosureField;

// Which fields each role may see after an emergency scan.
// GENERAL_USER (bystander): FR-06 / GU-05 -> blood type, allergies,
//   chronic conditions, emergency contacts (no medications, no full history).
// VOLUNTEER_DONOR inherits everything a general user can see.
// HOSPITAL_STAFF: full emergency-relevant data.
// SYSTEM_OPERATOR: none (NFR-09, operators only see anonymized analytics).
const visible: Record<Role, DisclosureField[]> = {
  GENERAL_USER: [F.BASIC_INFO, F.BLOOD_TYPE, F.ALLERGIES, F.CHRONIC_CONDITIONS, F.EMERGENCY_CONTACTS],
  VOLUNTEER_DONOR: [F.BASIC_INFO, F.BLOOD_TYPE, F.ALLERGIES, F.CHRONIC_CONDITIONS, F.EMERGENCY_CONTACTS],
  HOSPITAL_STAFF: [
    F.BASIC_INFO,
    F.BLOOD_TYPE,
    F.ALLERGIES,
    F.CHRONIC_CONDITIONS,
    F.MEDICATIONS,
    F.EMERGENCY_CONTACTS,
  ],
  SYSTEM_OPERATOR: [],
};

// Build one row per (role, field) so every combination exists explicitly.
export const disclosurePolicies: Policy[] = (Object.keys(visible) as Role[]).flatMap((role) =>
  (Object.values(F) as DisclosureField[]).map((field) => ({
    role,
    field,
    canView: visible[role].includes(field),
  })),
);