-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('GENERAL_USER', 'VOLUNTEER_DONOR', 'HOSPITAL_STAFF', 'SYSTEM_OPERATOR');

-- CreateEnum
CREATE TYPE "blood_group_enum" AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');

-- CreateEnum
CREATE TYPE "disclosure_field_enum" AS ENUM ('BASIC_INFO', 'BLOOD_TYPE', 'ALLERGIES', 'CHRONIC_CONDITIONS', 'MEDICATIONS', 'EMERGENCY_CONTACTS');

-- CreateEnum
CREATE TYPE "allergy_category" AS ENUM ('MEDICATION', 'FOOD', 'ENVIRONMENTAL', 'OTHER');

-- CreateEnum
CREATE TYPE "condition_category" AS ENUM ('CARDIAC', 'RESPIRATORY', 'DIABETES', 'NEUROLOGICAL', 'OTHER');

-- CreateTable
CREATE TABLE "users" (
    "user_id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "phone_number" TEXT NOT NULL,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" UUID NOT NULL,
    "role" "user_role" NOT NULL,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role")
);

-- CreateTable
CREATE TABLE "user_devices" (
    "device_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "fcm_token" TEXT NOT NULL,
    "platform" TEXT,
    "last_seen_at" TIMESTAMP(3),

    CONSTRAINT "user_devices_pkey" PRIMARY KEY ("device_id")
);

-- CreateTable
CREATE TABLE "medical_profiles" (
    "profile_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "blood_group" "blood_group_enum" NOT NULL,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "medical_profiles_pkey" PRIMARY KEY ("profile_id")
);

-- CreateTable
CREATE TABLE "role_disclosure_policies" (
    "role" "user_role" NOT NULL,
    "field" "disclosure_field_enum" NOT NULL,
    "can_view" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "role_disclosure_policies_pkey" PRIMARY KEY ("role","field")
);

-- CreateTable
CREATE TABLE "allergies_catalog" (
    "allergy_catalog_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "category" "allergy_category" NOT NULL,
    "description" TEXT,

    CONSTRAINT "allergies_catalog_pkey" PRIMARY KEY ("allergy_catalog_id")
);

-- CreateTable
CREATE TABLE "chronic_conditions_catalog" (
    "condition_catalog_id" UUID NOT NULL,
    "icd_code" TEXT,
    "name" TEXT NOT NULL,
    "category" "condition_category" NOT NULL,

    CONSTRAINT "chronic_conditions_catalog_pkey" PRIMARY KEY ("condition_catalog_id")
);

-- CreateTable
CREATE TABLE "medications_catalog" (
    "medication_catalog_id" UUID NOT NULL,
    "generic_name" TEXT NOT NULL,
    "brand_name" TEXT,
    "active_ingredient" TEXT,

    CONSTRAINT "medications_catalog_pkey" PRIMARY KEY ("medication_catalog_id")
);

-- CreateTable
CREATE TABLE "profile_allergies" (
    "profile_id" UUID NOT NULL,
    "allergy_catalog_id" UUID NOT NULL,

    CONSTRAINT "profile_allergies_pkey" PRIMARY KEY ("profile_id","allergy_catalog_id")
);

-- CreateTable
CREATE TABLE "profile_chronic_conditions" (
    "profile_id" UUID NOT NULL,
    "condition_catalog_id" UUID NOT NULL,

    CONSTRAINT "profile_chronic_conditions_pkey" PRIMARY KEY ("profile_id","condition_catalog_id")
);

-- CreateTable
CREATE TABLE "profile_medications" (
    "profile_id" UUID NOT NULL,
    "medication_catalog_id" UUID NOT NULL,

    CONSTRAINT "profile_medications_pkey" PRIMARY KEY ("profile_id","medication_catalog_id")
);

-- CreateTable
CREATE TABLE "emergency_contacts" (
    "contact_id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "linked_user_id" UUID,
    "contact_name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "phone_number" TEXT NOT NULL,

    CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("contact_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_number_key" ON "users"("phone_number");

-- CreateIndex
CREATE UNIQUE INDEX "user_devices_fcm_token_key" ON "user_devices"("fcm_token");

-- CreateIndex
CREATE INDEX "user_devices_user_id_idx" ON "user_devices"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "medical_profiles_user_id_key" ON "medical_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "allergies_catalog_name_key" ON "allergies_catalog"("name");

-- CreateIndex
CREATE UNIQUE INDEX "chronic_conditions_catalog_icd_code_key" ON "chronic_conditions_catalog"("icd_code");

-- CreateIndex
CREATE UNIQUE INDEX "chronic_conditions_catalog_name_key" ON "chronic_conditions_catalog"("name");

-- CreateIndex
CREATE INDEX "emergency_contacts_profile_id_idx" ON "emergency_contacts"("profile_id");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_devices" ADD CONSTRAINT "user_devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_profiles" ADD CONSTRAINT "medical_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_allergies" ADD CONSTRAINT "profile_allergies_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "medical_profiles"("profile_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_allergies" ADD CONSTRAINT "profile_allergies_allergy_catalog_id_fkey" FOREIGN KEY ("allergy_catalog_id") REFERENCES "allergies_catalog"("allergy_catalog_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_chronic_conditions" ADD CONSTRAINT "profile_chronic_conditions_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "medical_profiles"("profile_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_chronic_conditions" ADD CONSTRAINT "profile_chronic_conditions_condition_catalog_id_fkey" FOREIGN KEY ("condition_catalog_id") REFERENCES "chronic_conditions_catalog"("condition_catalog_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_medications" ADD CONSTRAINT "profile_medications_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "medical_profiles"("profile_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_medications" ADD CONSTRAINT "profile_medications_medication_catalog_id_fkey" FOREIGN KEY ("medication_catalog_id") REFERENCES "medications_catalog"("medication_catalog_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "medical_profiles"("profile_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_linked_user_id_fkey" FOREIGN KEY ("linked_user_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
