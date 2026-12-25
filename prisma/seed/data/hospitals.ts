const rows: [code: string, name: string, governorate: string, lat: number, lng: number][] = [
  ["H01", "Kasr Al-Ainy (Al Manial University Hospital)", "Cairo", 30.03236, 31.22689],
  ["H02", "Ain Shams University Hospitals (El Demerdash)", "Cairo", 30.07417, 31.27659],
  ["H03", "Ain Shams University Specialized Hospital", "Cairo", 30.07849, 31.28764],
  ["H04", "Dar Al Fouad Hospital (6th of October)", "Giza", 29.99865, 30.96743],
  ["H05", "Mansoura University Hospitals", "Dakahlia", 31.04404, 31.36384],
  ["H06", "Assiut University Hospitals", "Assiut", 27.18487, 31.16615],
  ["H07", "Alexandria University Main Hospital (El Meri)", "Alexandria", 31.20213, 29.90638],
  ["H08", "Ganzouri Specialized Hospital", "Cairo", 30.09746, 31.30985],
  ["H09", "Assiut University Emergency & Trauma Hospital", "Assiut", 27.18273, 31.16603],
  ["H10", "Imbaba General Hospital", "Giza", 30.06566, 31.20763],
];

export const hospitals = rows.map(([code, name, governorate, latitude, longitude]) => ({
  name,
  licenseNumber: `SEED-${code}`, // placeholder
  address: governorate,          // placeholder
  contactPhone: "N/A",           // placeholder
  latitude,
  longitude,
  credentialStatus: "VERIFIED" as const, // for testing
}));