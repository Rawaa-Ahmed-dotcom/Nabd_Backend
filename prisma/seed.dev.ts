import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../src/config/prisma.js";
import { HospitalDepartment, Role } from "../src/generated/prisma/client.js";

// Development only. Never run this against a real database.
if (process.env.NODE_ENV === "production") {
  console.error("seed.dev must never run in production");
  process.exit(1);
}

const devPassword: string = process.env.DEV_SEED_PASSWORD ?? "";
if (devPassword.length < 12) {
  console.error("Set DEV_SEED_PASSWORD (12+ chars) in your local .env");
  process.exit(1);
}

async function main() {
  const passwordHash = await bcrypt.hash(devPassword, 12);

  // ---- System operator ----
  const operator = await prisma.user.upsert({
    where: { email: "operator@nabd.test" },
    update: { passwordHash, isVerified: true },
    create: {
      fullName: "Dev Operator",
      email: "operator@nabd.test",
      passwordHash,
      isVerified: true,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_role: { userId: operator.id, role: Role.SYSTEM_OPERATOR } },
    update: {},
    create: { userId: operator.id, role: Role.SYSTEM_OPERATOR },
  });

  // ---- Hospital staff (needs the hospital created by `prisma db seed`) ----
  const hospital = await prisma.hospital.findUniqueOrThrow({
    where: { licenseNumber: "SEED-H01" },
  });

  const staff = await prisma.user.upsert({
    where: { email: "staff@nabd.test" },
    update: { passwordHash, isVerified: true },
    create: {
      fullName: "Dev Staff",
      email: "staff@nabd.test",
      passwordHash,
      isVerified: true,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_role: { userId: staff.id, role: Role.HOSPITAL_STAFF } },
    update: {},
    create: { userId: staff.id, role: Role.HOSPITAL_STAFF },
  });
  await prisma.hospitalStaffProfile.upsert({
    where: { userId: staff.id },
    update: { hospitalId: hospital.id },
    create: {
      userId: staff.id,
      hospitalId: hospital.id,
      department: HospitalDepartment.EMERGENCY_ER,
      medicalLicenseId: "DEV-001",
    },
  });

  console.log("Dev operator and staff ready");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());