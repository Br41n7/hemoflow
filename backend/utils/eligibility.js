const { differenceInDays, parseISO, addDays, format } = require('date-fns');

const DONATION_INTERVAL_DAYS = 56;
const EXPIRATION_BLOOD_DAYS = 42;
const EXPIRATION_PLATELETS_DAYS = 5;

/**
 * Checks if a donor is eligible based on their last donation date.
 */
function isDonorEligible(lastDonationDate) {
  if (!lastDonationDate) return true;
  const daysSinceLastDonation = differenceInDays(new Date(), parseISO(lastDonationDate));
  return daysSinceLastDonation >= DONATION_INTERVAL_DAYS;
}

/**
 * Calculates the expiration date based on component type and collection date.
 */
function calculateExpirationDate(collectionDate, componentType) {
  const date = parseISO(collectionDate);
  let expirationDate;
  
  if (componentType === 'Platelets') {
    expirationDate = addDays(date, EXPIRATION_PLATELETS_DAYS);
  } else {
    expirationDate = addDays(date, EXPIRATION_BLOOD_DAYS);
  }
  
  return format(expirationDate, 'yyyy-MM-dd');
}

/**
 * Checks if an inventory item is expired.
 */
function isExpired(expirationDate) {
  return differenceInDays(parseISO(expirationDate), new Date()) < 0;
}

module.exports = {
  isDonorEligible,
  calculateExpirationDate,
  isExpired
};
