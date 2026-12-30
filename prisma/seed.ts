import { prisma } from "../src/config/prisma.js";
import { allergies } from "./seed/data/allergies.js";
import { chronicConditions } from "./seed/data/conditions.js";
import { medications } from "./seed/data/medications.js";
import { disclosurePolicies } from "./seed/data/disclosure.js";
import { hospitals } from "./seed/data/hospitals.js";

async function main() {
  // Allergies: name is unique -> upsert
  for (const a of allergies) {
    await prisma.allergyCatalog.upsert({
      where: { name: a.name },
      update: {
        category: a.category,
        ...(a.description !== undefined ? { description: a.description } : {}),
      },
      create: a,
    });
  }
  console.log(`Allergies: ${allergies.length}`);

  // Chronic conditions: name is unique -> upsert
  for (const c of chronicConditions) {
    await prisma.chronicConditionCatalog.upsert({
      where: { name: c.name },
      update: { icdCode: c.icdCode, category: c.category },
      create: c,
    });
  }
  console.log(`Chronic conditions: ${chronicConditions.length}`);

  // Medications: no unique column, so check by generic + brand name first
  for (const m of medications) {
    const exists = await prisma.medicationCatalog.findFirst({
      where: { genericName: m.genericName, brandName: m.brandName ?? null },
    });
    if (!exists) await prisma.medicationCatalog.create({ data: m });
  }
  console.log(`Medications: ${medications.length}`);

  // Disclosure policies: composite key (role, field) -> upsert
  for (const p of disclosurePolicies) {
    await prisma.roleDisclosurePolicy.upsert({
      where: { role_field: { role: p.role, field: p.field } },
      update: { canView: p.canView },
      create: p,
    });
  }
  console.log(`Disclosure policies: ${disclosurePolicies.length}`);

  for (const h of hospitals) {
    await prisma.hospital.upsert({
      where: { licenseNumber: h.licenseNumber },
      update: h,
      create: h,
    });
  }
  console.log(`Seeded ${hospitals.length} hospitals`);

}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
