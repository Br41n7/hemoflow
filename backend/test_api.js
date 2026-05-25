const { isDonorEligible, calculateExpirationDate, isExpired } = require('./utils/eligibility');
const { getCompatibleDonors } = require('./utils/matching');
const { format, subDays, addDays } = require('date-fns');

function testEligibility() {
  console.log('Testing Donor Eligibility (56-day rule)...');
  const today = new Date();
  const sixtyDaysAgo = format(subDays(today, 60), 'yyyy-MM-dd');
  const tenDaysAgo = format(subDays(today, 10), 'yyyy-MM-dd');

  console.log(`- 60 days ago: ${isDonorEligible(sixtyDaysAgo) ? 'PASS' : 'FAIL'}`);
  console.log(`- 10 days ago: ${!isDonorEligible(tenDaysAgo) ? 'PASS' : 'FAIL'}`);
  console.log(`- Never donated: ${isDonorEligible(null) ? 'PASS' : 'FAIL'}`);
}

function testExpiration() {
  console.log('\nTesting Component Expiration...');
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  
  const bloodExp = calculateExpirationDate(todayStr, 'Whole Blood');
  const plateletExp = calculateExpirationDate(todayStr, 'Platelets');
  
  console.log(`- Whole Blood Expiration (42 days): ${bloodExp}`);
  console.log(`- Platelets Expiration (5 days): ${plateletExp}`);

  const pastDate = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  const futureDate = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  
  console.log(`- Is past date expired? ${isExpired(pastDate) ? 'PASS' : 'FAIL'}`);
  console.log(`- Is future date expired? ${!isExpired(futureDate) ? 'PASS' : 'FAIL'}`);
}

function testMatching() {
  console.log('\nTesting Blood Compatibility Matching...');
  
  const oNegCompatible = getCompatibleDonors('O-');
  const abPosCompatible = getCompatibleDonors('AB+');
  const aPosCompatible = getCompatibleDonors('A+');

  console.log(`- O- can receive from: ${oNegCompatible.join(', ')} (Expected: O-)`);
  console.log(`- AB+ can receive from: ${abPosCompatible.join(', ')} (Expected All 8)`);
  console.log(`- A+ can receive from: ${aPosCompatible.join(', ')} (Expected: O-, O+, A-, A+)`);

  if (oNegCompatible.includes('O-') && oNegCompatible.length === 1) console.log('O- Match: PASS');
  if (abPosCompatible.length === 8) console.log('AB+ Match: PASS');
}

try {
  testEligibility();
  testExpiration();
  testMatching();
  console.log('\nAll Backend Logic Tests Completed.');
} catch (error) {
  console.error('Test Suite Failed:', error);
}
