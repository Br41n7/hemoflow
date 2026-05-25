const compatibilityMatrix = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+']
};

/**
 * Returns a list of blood types that can receive the given donor blood type.
 */
function getRecipients(donorType) {
  return compatibilityMatrix[donorType] || [];
}

/**
 * Returns a list of blood types that a patient with the given blood type can receive.
 */
function getCompatibleDonors(patientType) {
  const compatible = [];
  for (const [donorType, recipients] of Object.entries(compatibilityMatrix)) {
    if (recipients.includes(patientType)) {
      compatible.push(donorType);
    }
  }
  return compatible;
}

module.exports = {
  getRecipients,
  getCompatibleDonors
};
