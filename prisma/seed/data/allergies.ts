import { AllergyCategory } from "../../../src/generated/prisma/client.js";

const C = AllergyCategory;

export const allergies: { name: string; category: AllergyCategory; description?: string }[] = [
  // Medication
  { name: "Penicillin", category: C.MEDICATION, description: "Penicillin-class antibiotics" },
  { name: "Amoxicillin", category: C.MEDICATION },
  { name: "Cephalosporins", category: C.MEDICATION },
  { name: "Sulfonamides (Sulfa drugs)", category: C.MEDICATION },
  { name: "Aspirin", category: C.MEDICATION },
  { name: "NSAIDs (Ibuprofen, Diclofenac)", category: C.MEDICATION },
  { name: "Codeine / Opioids", category: C.MEDICATION },
  { name: "Local anesthetics (Lidocaine)", category: C.MEDICATION },
  { name: "Iodine contrast dye", category: C.MEDICATION },
  { name: "Macrolide antibiotics", category: C.MEDICATION },
  // Food
  { name: "Peanuts", category: C.FOOD },
  { name: "Tree nuts", category: C.FOOD },
  { name: "Milk (dairy)", category: C.FOOD },
  { name: "Eggs", category: C.FOOD },
  { name: "Wheat / Gluten", category: C.FOOD },
  { name: "Soy", category: C.FOOD },
  { name: "Fish", category: C.FOOD },
  { name: "Shellfish", category: C.FOOD },
  { name: "Sesame", category: C.FOOD },
  // Environmental
  { name: "Pollen", category: C.ENVIRONMENTAL },
  { name: "Dust mites", category: C.ENVIRONMENTAL },
  { name: "Mold", category: C.ENVIRONMENTAL },
  { name: "Pet dander", category: C.ENVIRONMENTAL },
  { name: "Insect stings (bee / wasp venom)", category: C.ENVIRONMENTAL },
  // Other
  { name: "Latex", category: C.OTHER },
  { name: "Nickel", category: C.OTHER },
];