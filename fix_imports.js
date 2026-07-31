const fs = require('fs');
const path = require('path');

const filesToProcess = [
  'src/screens/CustomerDetailsScreen.tsx',
  'src/screens/CustomerListScreen.tsx',
  'src/screens/GalleryScreen.tsx',
  'src/screens/PricingScreen.tsx',
  'src/screens/WorkBuilderScreen.tsx',
  'src/screens/WorkDetailsScreen.tsx'
];

filesToProcess.forEach(file => {
  const fullPath = path.join('d:/crewvia-works/ra/apps/mobile', file);
  if (!fs.existsSync(fullPath)) {
    console.log(`File not found: ${fullPath}`);
    return;
  }

  let content = fs.readFileSync(fullPath, 'utf8');

  content = content.replace(/import Dialog from '\.\.\/\.\.\/services\/DialogService';/g, "import Dialog from '../services/DialogService';");

  fs.writeFileSync(fullPath, content, 'utf8');
  console.log(`Processed: ${file}`);
});
