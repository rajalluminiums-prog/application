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

  // Check if Alert is imported from react-native
  if (content.includes("import {") && content.includes("Alert")) {
    content = content.replace(/\bAlert\b,?/g, (match) => {
      // If it's the exact import inside react-native braces, we could remove it, but it's complex with regex.
      // Easiest is just replace Alert.alert with Dialog.alert and add import.
      return match;
    });
  }

  content = content.replace(/Alert\.alert\(/g, 'Dialog.alert(');

  // Add import if not exists
  if (!content.includes('DialogService') && content.includes('Dialog.alert(')) {
    // Find last import
    const lastImportIndex = content.lastIndexOf('import ');
    const endOfLastImport = content.indexOf('\n', lastImportIndex);
    
    // Determine relative path based on file depth
    const relativePath = file.split('/').length === 3 ? '../../services/DialogService' : '../services/DialogService';

    content = content.slice(0, endOfLastImport + 1) + `import Dialog from '${relativePath}';\n` + content.slice(endOfLastImport + 1);
  }

  fs.writeFileSync(fullPath, content, 'utf8');
  console.log(`Processed: ${file}`);
});
