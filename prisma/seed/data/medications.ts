// Sample list of commonly used medications (generic + a common brand name).
// Review and extend it with the brands that matter for your target market.
export const medications: { genericName: string; brandName?: string; activeIngredient: string }[] = [
  // Pain / fever
  { genericName: "Paracetamol", brandName: "Panadol", activeIngredient: "Paracetamol" },
  { genericName: "Ibuprofen", brandName: "Brufen", activeIngredient: "Ibuprofen" },
  { genericName: "Diclofenac", brandName: "Cataflam", activeIngredient: "Diclofenac" },
  { genericName: "Aspirin 75 mg", brandName: "Aspocid", activeIngredient: "Acetylsalicylic acid" },
  // Antibiotics
  { genericName: "Amoxicillin / Clavulanic acid", brandName: "Augmentin", activeIngredient: "Amoxicillin, Clavulanic acid" },
  { genericName: "Azithromycin", brandName: "Zithromax", activeIngredient: "Azithromycin" },
  { genericName: "Ciprofloxacin", brandName: "Ciprobay", activeIngredient: "Ciprofloxacin" },
  { genericName: "Metronidazole", brandName: "Flagyl", activeIngredient: "Metronidazole" },
  // Cardiovascular
  { genericName: "Bisoprolol", brandName: "Concor", activeIngredient: "Bisoprolol" },
  { genericName: "Amlodipine", brandName: "Norvasc", activeIngredient: "Amlodipine" },
  { genericName: "Ramipril", brandName: "Tritace", activeIngredient: "Ramipril" },
  { genericName: "Losartan", brandName: "Cozaar", activeIngredient: "Losartan" },
  { genericName: "Valsartan", brandName: "Diovan", activeIngredient: "Valsartan" },
  { genericName: "Furosemide", brandName: "Lasix", activeIngredient: "Furosemide" },
  { genericName: "Atorvastatin", brandName: "Lipitor", activeIngredient: "Atorvastatin" },
  { genericName: "Clopidogrel", brandName: "Plavix", activeIngredient: "Clopidogrel" },
  { genericName: "Warfarin", brandName: "Marevan", activeIngredient: "Warfarin" },
  { genericName: "Rivaroxaban", brandName: "Xarelto", activeIngredient: "Rivaroxaban" },
  // Diabetes
  { genericName: "Metformin", brandName: "Glucophage", activeIngredient: "Metformin" },
  { genericName: "Glimepiride", brandName: "Amaryl", activeIngredient: "Glimepiride" },
  { genericName: "Insulin glargine", brandName: "Lantus", activeIngredient: "Insulin glargine" },
  { genericName: "Insulin aspart", brandName: "NovoRapid", activeIngredient: "Insulin aspart" },
  // Respiratory / allergy
  { genericName: "Salbutamol", brandName: "Ventolin", activeIngredient: "Salbutamol" },
  { genericName: "Cetirizine", brandName: "Zyrtec", activeIngredient: "Cetirizine" },
  // GI
  { genericName: "Esomeprazole", brandName: "Nexium", activeIngredient: "Esomeprazole" },
  { genericName: "Pantoprazole", brandName: "Controloc", activeIngredient: "Pantoprazole" },
  // Endocrine / steroids
  { genericName: "Levothyroxine", brandName: "Eltroxin", activeIngredient: "Levothyroxine" },
  { genericName: "Prednisolone", brandName: "Deltacortril", activeIngredient: "Prednisolone" },
  // Neurology
  { genericName: "Carbamazepine", brandName: "Tegretol", activeIngredient: "Carbamazepine" },
  { genericName: "Valproate", brandName: "Depakine", activeIngredient: "Valproic acid" },
  { genericName: "Levetiracetam", brandName: "Keppra", activeIngredient: "Levetiracetam" },
];