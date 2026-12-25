import { ConditionCategory } from "../../../src/generated/prisma/client.js";

const C = ConditionCategory;

export const chronicConditions: { icdCode: string; name: string; category: ConditionCategory }[] = [
  // Diabetes
  { icdCode: "E10", name: "Type 1 diabetes mellitus", category: C.DIABETES },
  { icdCode: "E11", name: "Type 2 diabetes mellitus", category: C.DIABETES },
  // Cardiac
  { icdCode: "I10", name: "Hypertension (high blood pressure)", category: C.CARDIAC },
  { icdCode: "I25", name: "Coronary artery disease", category: C.CARDIAC },
  { icdCode: "I50", name: "Heart failure", category: C.CARDIAC },
  { icdCode: "I48", name: "Atrial fibrillation", category: C.CARDIAC },
  { icdCode: "I42", name: "Cardiomyopathy", category: C.CARDIAC },
  { icdCode: "I05", name: "Rheumatic mitral valve disease", category: C.CARDIAC },
  // Respiratory
  { icdCode: "J45", name: "Asthma", category: C.RESPIRATORY },
  { icdCode: "J44", name: "Chronic obstructive pulmonary disease (COPD)", category: C.RESPIRATORY },
  // Neurological
  { icdCode: "G40", name: "Epilepsy", category: C.NEUROLOGICAL },
  { icdCode: "G20", name: "Parkinson's disease", category: C.NEUROLOGICAL },
  { icdCode: "G30", name: "Alzheimer's disease", category: C.NEUROLOGICAL },
  { icdCode: "G43", name: "Migraine", category: C.NEUROLOGICAL },
  { icdCode: "I69", name: "History of stroke", category: C.NEUROLOGICAL },
  // Other
  { icdCode: "N18", name: "Chronic kidney disease", category: C.OTHER },
  { icdCode: "E03", name: "Hypothyroidism", category: C.OTHER },
  { icdCode: "E05", name: "Hyperthyroidism", category: C.OTHER },
  { icdCode: "M06", name: "Rheumatoid arthritis", category: C.OTHER },
  { icdCode: "D57", name: "Sickle cell disease", category: C.OTHER },
  { icdCode: "D56", name: "Thalassemia", category: C.OTHER },
  { icdCode: "D66", name: "Hemophilia A", category: C.OTHER },
  { icdCode: "B18.1", name: "Chronic hepatitis B", category: C.OTHER },
  { icdCode: "B18.2", name: "Chronic hepatitis C", category: C.OTHER },
  { icdCode: "K74", name: "Liver cirrhosis", category: C.OTHER },
  { icdCode: "K21", name: "Gastroesophageal reflux disease (GERD)", category: C.OTHER },
];