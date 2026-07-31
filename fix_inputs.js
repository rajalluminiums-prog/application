const fs = require('fs');
const path = require('path');
const d = 'd:/crewvia-works/ra/apps/mobile/src/screens';

fs.readdirSync(d).forEach(f => {
  if (!f.endsWith('.tsx')) return;
  const p = path.join(d, f);
  let c = fs.readFileSync(p, 'utf8');
  let orig = c;
  
  c = c.replace(/<TextInput([\s\S]*?)\/>/g, (match, p1) => {
    if (p1.includes('placeholderTextColor')) return match;
    // only if it has placeholder
    if (!p1.includes('placeholder')) return match;
    return `<TextInput${p1} placeholderTextColor={theme.colors.textMuted} />`;
  });
  
  if (orig !== c) {
    fs.writeFileSync(p, c);
    console.log('Updated ' + f);
  }
});
