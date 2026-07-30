const fs = require('fs');

let f1 = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerListScreen.tsx';
let c1 = fs.readFileSync(f1, 'utf8');
c1 = c1.replace(
  /const \{ data: customers, isLoading, refetch, isRefetching \} = useCustomers\(/,
  "const { data: customers, isLoading, isError, refetch, isRefetching } = useCustomers("
);
fs.writeFileSync(f1, c1, 'utf8');

let f2 = 'd:/crewvia-works/ra/apps/mobile/src/screens/WorkListScreen.tsx';
let c2 = fs.readFileSync(f2, 'utf8');
c2 = c2.replace(
  /const \{ data: works, isLoading, refetch, isRefetching \} = useWorks\(/,
  "const { data: works, isLoading, isError, refetch, isRefetching } = useWorks("
);
fs.writeFileSync(f2, c2, 'utf8');
