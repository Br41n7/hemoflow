const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENT_TYPES = ['Whole Blood', 'PRBCs', 'Platelets'];
const URGENCY_LEVELS = ['Normal', 'Urgent', 'Critical'];
const GENDERS = ['Male', 'Female', 'Other'];

function validateDonor(body) {
  const errors = [];
  const { full_name, dob, gender, blood_type, contact_info } = body;

  if (!full_name || typeof full_name !== 'string' || full_name.trim().length < 2)
    errors.push('full_name must be at least 2 characters');
  if (!dob || isNaN(Date.parse(dob)))
    errors.push('dob must be a valid date');
  if (dob && new Date(dob) > new Date())
    errors.push('dob cannot be in the future');
  if (gender && !GENDERS.includes(gender))
    errors.push(`gender must be one of: ${GENDERS.join(', ')}`);
  if (!blood_type || !BLOOD_TYPES.includes(blood_type))
    errors.push(`blood_type must be one of: ${BLOOD_TYPES.join(', ')}`);
  if (!contact_info || typeof contact_info !== 'string' || contact_info.trim().length < 3)
    errors.push('contact_info is required');

  return errors;
}

function validateInventory(body) {
  const errors = [];
  const { blood_type, component_type, collection_date } = body;

  if (!blood_type || !BLOOD_TYPES.includes(blood_type))
    errors.push(`blood_type must be one of: ${BLOOD_TYPES.join(', ')}`);
  if (!component_type || !COMPONENT_TYPES.includes(component_type))
    errors.push(`component_type must be one of: ${COMPONENT_TYPES.join(', ')}`);
  if (!collection_date || isNaN(Date.parse(collection_date)))
    errors.push('collection_date must be a valid date');
  if (collection_date && new Date(collection_date) > new Date())
    errors.push('collection_date cannot be in the future');

  return errors;
}

function validateRequest(body) {
  const errors = [];
  const { patient_name, blood_type, units, urgency } = body;

  if (!patient_name || typeof patient_name !== 'string' || patient_name.trim().length < 2)
    errors.push('patient_name must be at least 2 characters');
  if (!blood_type || !BLOOD_TYPES.includes(blood_type))
    errors.push(`blood_type must be one of: ${BLOOD_TYPES.join(', ')}`);
  if (!units || !Number.isInteger(Number(units)) || Number(units) < 1 || Number(units) > 100)
    errors.push('units must be an integer between 1 and 100');
  if (!urgency || !URGENCY_LEVELS.includes(urgency))
    errors.push(`urgency must be one of: ${URGENCY_LEVELS.join(', ')}`);

  return errors;
}

function validateTempLog(body) {
  const errors = [];
  const { unit_id, temperature } = body;

  if (!unit_id || typeof unit_id !== 'string' || unit_id.trim().length < 1)
    errors.push('unit_id is required');
  if (temperature === undefined || isNaN(parseFloat(temperature)))
    errors.push('temperature must be a number');
  if (parseFloat(temperature) < -80 || parseFloat(temperature) > 50)
    errors.push('temperature must be between -80 and 50 °C');

  return errors;
}

function withValidation(validator) {
  return (req, res, next) => {
    const errors = validator(req.body);
    if (errors.length > 0) {
      return res.status(422).json({ error: 'Validation failed', details: errors });
    }
    next();
  };
}

module.exports = {
  validateDonor: withValidation(validateDonor),
  validateInventory: withValidation(validateInventory),
  validateRequest: withValidation(validateRequest),
  validateTempLog: withValidation(validateTempLog),
};
