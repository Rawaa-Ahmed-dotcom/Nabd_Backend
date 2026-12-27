import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/AppError.js";
import { logProfileChange } from "../audit/audit.writer.js";
import {
  MAX_EMERGENCY_CONTACTS,
  type AddContactsInput,
  type UpdateContactInput,
} from "./emergency-contacts.schemas.js";

const contactSelect = {
  id: true,
  contactName: true,
  relationship: true,
  phoneNumber: true,
  linkedUserId: true,
} as const;

async function getProfileId(userId: string): Promise<string> {
  const profile = await prisma.medicalProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!profile) throw new AppError(404, "Medical profile not found");
  return profile.id;
}

export async function listContacts(userId: string) {
  const profileId = await getProfileId(userId);
  return prisma.emergencyContact.findMany({ where: { profileId }, select: contactSelect });
}

export async function addContacts(userId: string, input: AddContactsInput) {
  const profileId = await getProfileId(userId);

  const existing = await prisma.emergencyContact.count({ where: { profileId } });
  if (existing + input.contacts.length > MAX_EMERGENCY_CONTACTS) {
    throw new AppError(400, `A maximum of ${MAX_EMERGENCY_CONTACTS} emergency contacts is allowed`);
  }

  // If the phone belongs to a registered user, link the accounts (push instead of SMS)
  const registered = await prisma.user.findMany({
    where: { phoneNumber: { in: input.contacts.map((c) => c.phoneNumber) } },
    select: { id: true, phoneNumber: true },
  });
  const userByPhone = new Map(
    registered
      .filter((u) => u.id !== userId && u.phoneNumber)
      .map((u) => [u.phoneNumber as string, u.id]),
  );

  await prisma.$transaction(async (tx) => {
    await tx.emergencyContact.createMany({
      data: input.contacts.map((c) => ({
        profileId,
        contactName: c.contactName,
        relationship: c.relationship,
        phoneNumber: c.phoneNumber,
        linkedUserId: userByPhone.get(c.phoneNumber) ?? null,
      })),
    });
    await logProfileChange(tx, userId, profileId, "emergencyContacts");
  });

  return prisma.emergencyContact.findMany({ where: { profileId }, select: contactSelect });
}

export async function deleteContact(userId: string, contactId: string) {
  const profileId = await getProfileId(userId);

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.emergencyContact.deleteMany({
      where: { id: contactId, profileId },
    });
    if (count === 0) throw new AppError(404, "Emergency contact not found");
    await logProfileChange(tx, userId, profileId, "emergencyContacts");
  });
}

export async function updateContact(
  userId: string,
  contactId: string,
  input: UpdateContactInput,
) {
  const profileId = await getProfileId(userId);

  // Scoped by profileId so a user can only edit their own contacts
  const contact = await prisma.emergencyContact.findFirst({
    where: { id: contactId, profileId },
    select: { phoneNumber: true },
  });
  if (!contact) throw new AppError(404, "Emergency contact not found");

  const data: {
    contactName?: string;
    relationship?: string;
    phoneNumber?: string;
    linkedUserId?: string | null;
  } = {};
  if (input.contactName !== undefined) data.contactName = input.contactName;
  if (input.relationship !== undefined) data.relationship = input.relationship;

  // If the phone changed, re-link to a registered user (or clear the link)
  if (input.phoneNumber !== undefined && input.phoneNumber !== contact.phoneNumber) {
    data.phoneNumber = input.phoneNumber;
    const registered = await prisma.user.findFirst({
      where: { phoneNumber: input.phoneNumber, id: { not: userId } },
      select: { id: true },
    });
    data.linkedUserId = registered?.id ?? null;
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.emergencyContact.update({
      where: { id: contactId },
      data,
      select: contactSelect,
    });
    await logProfileChange(tx, userId, profileId, "emergencyContacts");
    return updated;
  });
}