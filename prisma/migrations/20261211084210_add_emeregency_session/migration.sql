-- CreateEnum
CREATE TYPE "trigger_source_enum" AS ENUM ('QR_SCAN', 'SOS_BUTTON');

-- CreateEnum
CREATE TYPE "triage_level_enum" AS ENUM ('CRITICAL_RED', 'URGENT_YELLOW', 'STABLE_GREEN');

-- CreateEnum
CREATE TYPE "session_status_enum" AS ENUM ('ACTIVE', 'IN_TRANSIT', 'HANDED_OVER', 'CLOSED', 'FALSE_ALARM', 'EXPIRED');

-- CreateEnum
CREATE TYPE "audit_action_enum" AS ENUM ('QR_SCAN', 'VIEW_PROFILE', 'UPDATE_PROFILE', 'SOS_TRIGGER', 'SESSION_CREATE', 'SESSION_STATUS_CHANGE', 'TRIAGE_NOTE_ADD', 'HOSPITAL_ROUTING_RESPONSE', 'BLOOD_REQUEST_CREATE', 'DONOR_DISPATCH', 'DONATION_CONFIRM', 'HOSPITAL_VERIFY', 'TOKEN_REVOKE');

-- CreateEnum
CREATE TYPE "credential_status_enum" AS ENUM ('PENDING', 'VERIFIED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "er_capacity_enum" AS ENUM ('AVAILABLE', 'LIMITED', 'FULL');

-- CreateEnum
CREATE TYPE "hospital_dept_enum" AS ENUM ('EMERGENCY_ER', 'BLOOD_BANK', 'ADMINISTRATION');

-- CreateEnum
CREATE TYPE "hospital_request_status_enum" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'TIMED_OUT');

-- CreateEnum
CREATE TYPE "transcription_status_enum" AS ENUM ('NOT_REQUIRED', 'PENDING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "emergency_sessions" (
    "session_id" UUID NOT NULL,
    "patient_id" UUID,
    "initiated_by_id" UUID,
    "anonymous_scanner_phone" TEXT,
    "anonymous_device_id" TEXT,
    "token_id" UUID,
    "receiving_hospital_id" UUID,
    "trigger_source" "trigger_source_enum" NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "triage_level" "triage_level_enum",
    "status" "session_status_enum" NOT NULL DEFAULT 'ACTIVE',
    "estimated_arrival_time" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMP(3),

    CONSTRAINT "emergency_sessions_pkey" PRIMARY KEY ("session_id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "log_id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_role" "user_role",
    "action_type" "audit_action_enum" NOT NULL,
    "target_entity" TEXT NOT NULL,
    "target_record_id" UUID NOT NULL,
    "session_id" UUID,
    "disclosed_attributes" JSONB,
    "ip_address" TEXT,
    "device_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("log_id")
);

-- CreateTable
CREATE TABLE "hospitals" (
    "hospital_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "license_number" TEXT NOT NULL,
    "credential_status" "credential_status_enum" NOT NULL DEFAULT 'PENDING',
    "verified_by_operator_id" UUID,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "contact_phone" TEXT NOT NULL,
    "er_bed_capacity_status" "er_capacity_enum" NOT NULL DEFAULT 'AVAILABLE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hospitals_pkey" PRIMARY KEY ("hospital_id")
);

-- CreateTable
CREATE TABLE "hospital_staff_profiles" (
    "staff_profile_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "hospital_id" UUID NOT NULL,
    "department" "hospital_dept_enum" NOT NULL,
    "medical_license_id" TEXT NOT NULL,

    CONSTRAINT "hospital_staff_profiles_pkey" PRIMARY KEY ("staff_profile_id")
);

-- CreateTable
CREATE TABLE "session_hospital_requests" (
    "routing_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "hospital_id" UUID NOT NULL,
    "attempt_order" INTEGER NOT NULL,
    "distance_km" DOUBLE PRECISION,
    "status" "hospital_request_status_enum" NOT NULL DEFAULT 'PENDING',
    "responded_by_staff_id" UUID,
    "rejection_reason" TEXT,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responded_at" TIMESTAMP(3),

    CONSTRAINT "session_hospital_requests_pkey" PRIMARY KEY ("routing_id")
);

-- CreateTable
CREATE TABLE "field_triage_notes" (
    "note_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "raw_audio_url" TEXT,
    "transcribed_text" TEXT,
    "transcription_status" "transcription_status_enum" NOT NULL DEFAULT 'NOT_REQUIRED',
    "structured_vitals" JSONB,
    "is_voice_dictated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "field_triage_notes_pkey" PRIMARY KEY ("note_id")
);

-- CreateTable
CREATE TABLE "hospital_assessments" (
    "assessment_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "attending_staff_id" UUID NOT NULL,
    "clinical_notes" TEXT,
    "requires_blood" BOOLEAN NOT NULL DEFAULT false,
    "assigned_bed_ward" TEXT,
    "assessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hospital_assessments_pkey" PRIMARY KEY ("assessment_id")
);

-- CreateIndex
CREATE INDEX "emergency_sessions_patient_id_idx" ON "emergency_sessions"("patient_id");

-- CreateIndex
CREATE INDEX "emergency_sessions_status_expires_at_idx" ON "emergency_sessions"("status", "expires_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");

-- CreateIndex
CREATE INDEX "audit_logs_session_id_idx" ON "audit_logs"("session_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "hospitals_license_number_key" ON "hospitals"("license_number");

-- CreateIndex
CREATE UNIQUE INDEX "hospital_staff_profiles_user_id_key" ON "hospital_staff_profiles"("user_id");

-- CreateIndex
CREATE INDEX "hospital_staff_profiles_hospital_id_idx" ON "hospital_staff_profiles"("hospital_id");

-- CreateIndex
CREATE INDEX "session_hospital_requests_hospital_id_status_idx" ON "session_hospital_requests"("hospital_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "session_hospital_requests_session_id_hospital_id_key" ON "session_hospital_requests"("session_id", "hospital_id");

-- CreateIndex
CREATE INDEX "field_triage_notes_session_id_idx" ON "field_triage_notes"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "hospital_assessments_session_id_key" ON "hospital_assessments"("session_id");

-- AddForeignKey
ALTER TABLE "emergency_sessions" ADD CONSTRAINT "emergency_sessions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_sessions" ADD CONSTRAINT "emergency_sessions_initiated_by_id_fkey" FOREIGN KEY ("initiated_by_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_sessions" ADD CONSTRAINT "emergency_sessions_token_id_fkey" FOREIGN KEY ("token_id") REFERENCES "emergency_tokens"("token_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_sessions" ADD CONSTRAINT "emergency_sessions_receiving_hospital_id_fkey" FOREIGN KEY ("receiving_hospital_id") REFERENCES "hospitals"("hospital_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "emergency_sessions"("session_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospitals" ADD CONSTRAINT "hospitals_verified_by_operator_id_fkey" FOREIGN KEY ("verified_by_operator_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospital_staff_profiles" ADD CONSTRAINT "hospital_staff_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospital_staff_profiles" ADD CONSTRAINT "hospital_staff_profiles_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("hospital_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_hospital_requests" ADD CONSTRAINT "session_hospital_requests_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "emergency_sessions"("session_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_hospital_requests" ADD CONSTRAINT "session_hospital_requests_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("hospital_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_hospital_requests" ADD CONSTRAINT "session_hospital_requests_responded_by_staff_id_fkey" FOREIGN KEY ("responded_by_staff_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_triage_notes" ADD CONSTRAINT "field_triage_notes_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "emergency_sessions"("session_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "field_triage_notes" ADD CONSTRAINT "field_triage_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospital_assessments" ADD CONSTRAINT "hospital_assessments_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "emergency_sessions"("session_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hospital_assessments" ADD CONSTRAINT "hospital_assessments_attending_staff_id_fkey" FOREIGN KEY ("attending_staff_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
