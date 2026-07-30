const fs = require('fs');

let fileCRM = 'd:/crewvia-works/ra/apps/mobile/src/screens/CRMDashboardScreen.tsx';
let contentCRM = fs.readFileSync(fileCRM, 'utf8');
contentCRM = contentCRM.replace(
  /navigation\.navigate\('CustomerDetails', \{ customerId: customer\._id\s*\}\}\)\}/g,
  "navigation.navigate('CustomerDetails', { customerId: customer._id }); }}"
);
fs.writeFileSync(fileCRM, contentCRM, 'utf8');

let fileCustList = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerListScreen.tsx';
let contentCustList = fs.readFileSync(fileCustList, 'utf8');
contentCustList = contentCustList.replace(
  /navigation\.navigate\('CustomerDetails', \{ customerId: item\._id\s*\}\}\)\}/g,
  "navigation.navigate('CustomerDetails', { customerId: item._id }); }}"
);
fs.writeFileSync(fileCustList, contentCustList, 'utf8');

let fileCustDetails = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerDetailsScreen.tsx';
let contentCustDetails = fs.readFileSync(fileCustDetails, 'utf8');
contentCustDetails = contentCustDetails.replace(
  /navigation\.navigate\('WorkBuilder', \{ customerId\s*\}\}\)\}/g,
  "navigation.navigate('WorkBuilder', { customerId }); }}"
);
contentCustDetails = contentCustDetails.replace(
  /navigation\.navigate\('WorkDetails', \{ workId: work\._id\s*\}\}\)\}/g,
  "navigation.navigate('WorkDetails', { workId: work._id }); }}"
);
// Also for CustomerDetailsScreen, the first error was around 110:
// JSX expressions must have one parent element.
// Let's check what happened at 110.
console.log('CustomerDetails line 105-115:', contentCustDetails.split('\n').slice(100, 115).join('\n'));
fs.writeFileSync(fileCustDetails, contentCustDetails, 'utf8');

let fileWorkList = 'd:/crewvia-works/ra/apps/mobile/src/screens/WorkListScreen.tsx';
let contentWorkList = fs.readFileSync(fileWorkList, 'utf8');
contentWorkList = contentWorkList.replace(
  /navigation\.navigate\('WorkDetails', \{ workId: item\._id\s*\}\}\)\}/g,
  "navigation.navigate('WorkDetails', { workId: item._id }); }}"
);
fs.writeFileSync(fileWorkList, contentWorkList, 'utf8');

let fileWorkDetails = 'd:/crewvia-works/ra/apps/mobile/src/screens/WorkDetailsScreen.tsx';
let contentWorkDetails = fs.readFileSync(fileWorkDetails, 'utf8');
contentWorkDetails = contentWorkDetails.replace(
  /navigation\.navigate\('CustomerDetails', \{ customerId: customer\._id\s*\}\}\)\}/g,
  "navigation.navigate('CustomerDetails', { customerId: customer._id }); }}"
);
fs.writeFileSync(fileWorkDetails, contentWorkDetails, 'utf8');
