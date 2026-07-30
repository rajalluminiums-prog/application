const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'src/screens');
const files = [
  'CRMDashboardScreen.tsx',
  'CustomerListScreen.tsx',
  'CustomerDetailsScreen.tsx',
  'WorkListScreen.tsx',
  'WorkBuilderScreen.tsx',
  'WorkDetailsScreen.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(path.join(dir, file), 'utf8');

  // Add Haptics to all onPress
  content = content.replace(/onPress=\{([^\}]+)\}/g, (match, p1) => {
    if (p1.includes('Haptics')) return match;
    if (p1.startsWith('() => {')) {
      return `onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); ${p1.slice(7)}`;
    }
    if (p1.startsWith('() =>')) {
      return `onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); ${p1.slice(5)} }}`;
    }
    // Handle e => and similar
    if (p1.includes('=>')) return match;

    // Handle direct function references e.g., handleSave
    // BUT what if it's "logout"? Or "refetch"?
    // It's safer to just wrap it in an arrow function.
    return `onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); ${p1}(); }}`;
  });

  fs.writeFileSync(path.join(dir, file), content, 'utf8');
});
console.log('Haptics applied.');
