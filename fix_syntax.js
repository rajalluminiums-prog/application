const fs = require('fs');

let fileCRM = 'd:/crewvia-works/ra/apps/mobile/src/screens/CRMDashboardScreen.tsx';
let contentCRM = fs.readFileSync(fileCRM, 'utf8');
contentCRM = contentCRM.replace(
  /navigation\.navigate\('CustomerDetails', \{ customerId: customer\._id \}\}\)\}/g,
  "navigation.navigate('CustomerDetails', { customerId: customer._id }); }}"
);
// Print lines 125 to 150 to debug the View error
console.log(contentCRM.split('\n').slice(120, 155).join('\n'));
fs.writeFileSync(fileCRM, contentCRM, 'utf8');

let fileCustList = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerListScreen.tsx';
let contentCustList = fs.readFileSync(fileCustList, 'utf8');
contentCustList = contentCustList.replace(
  /navigation\.navigate\('CustomerDetails', \{ customerId: item\._id \}\}\)\}/g,
  "navigation.navigate('CustomerDetails', { customerId: item._id }); }}"
);
fs.writeFileSync(fileCustList, contentCustList, 'utf8');

let fileCustDetails = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerDetailsScreen.tsx';
let contentCustDetails = fs.readFileSync(fileCustDetails, 'utf8');
contentCustDetails = contentCustDetails.replace(
  /navigation\.navigate\('WorkBuilder', \{ customerId \}\}\)\}/g,
  "navigation.navigate('WorkBuilder', { customerId }); }}"
);
contentCustDetails = contentCustDetails.replace(
  /navigation\.navigate\('WorkDetails', \{ workId: work\._id \}\)\}/g, // wait
  "navigation.navigate('WorkDetails', { workId: work._id }); }}"
);
contentCustDetails = contentCustDetails.replace(
  /navigation\.navigate\('WorkDetails', \{ workId: work\._id \}\}\)\}/g, // wait
  "navigation.navigate('WorkDetails', { workId: work._id }); }}"
);
fs.writeFileSync(fileCustDetails, contentCustDetails, 'utf8');

let fileWorkList = 'd:/crewvia-works/ra/apps/mobile/src/screens/WorkListScreen.tsx';
let contentWorkList = fs.readFileSync(fileWorkList, 'utf8');
contentWorkList = contentWorkList.replace(
  /navigation\.navigate\('WorkDetails', \{ workId: item\._id \}\}\)\}/g,
  "navigation.navigate('WorkDetails', { workId: item._id }); }}"
);
fs.writeFileSync(fileWorkList, contentWorkList, 'utf8');

let fileWorkDetails = 'd:/crewvia-works/ra/apps/mobile/src/screens/WorkDetailsScreen.tsx';
let contentWorkDetails = fs.readFileSync(fileWorkDetails, 'utf8');
contentWorkDetails = contentWorkDetails.replace(
  /navigation\.navigate\('CustomerDetails', \{ customerId: customer\._id \}\}\)\}/g,
  "navigation.navigate('CustomerDetails', { customerId: customer._id }); }}"
);
fs.writeFileSync(fileWorkDetails, contentWorkDetails, 'utf8');
