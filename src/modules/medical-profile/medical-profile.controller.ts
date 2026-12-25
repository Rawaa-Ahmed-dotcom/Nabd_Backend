import type { Request, Response } from "express";
import * as contactsService from "./emergency-contacts.service.js";
import * as profileService from "./medical-profile.service.js";
import type { AddContactsInput, UpdateContactInput } from "./emergency-contacts.schemas.js";
import type { UpdateProfileInput } from "./medical-profile.schemas.js";

export async function getMe(req: Request, res: Response) {
  res.json(await profileService.getMyProfile(req.user!.id));
}

export async function updateMe(req: Request, res: Response) {
  res.json(await profileService.updateMyProfile(req.user!.id, req.body as UpdateProfileInput));
}

export async function listContacts(req: Request, res: Response) {
  res.json(await contactsService.listContacts(req.user!.id));
}

export async function addContacts(req: Request, res: Response) {
  const contacts = await contactsService.addContacts(req.user!.id, req.body as AddContactsInput);
  res.status(201).json(contacts);
}

export async function deleteContact(req: Request, res: Response) {
  await contactsService.deleteContact(req.user!.id, req.params.id as string);
  res.status(204).send();
}

export async function updateContact(req: Request, res: Response) {
  const contact = await contactsService.updateContact(
    req.user!.id,
    req.params.id as string,
    req.body as UpdateContactInput,
  );
  res.json(contact);
}