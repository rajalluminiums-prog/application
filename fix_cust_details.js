const fs = require('fs');
let file = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerDetailsScreen.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/onPress=\{\(\) => navigation\.goBack\(\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.goBack(); }}");
content = content.replace(/onPress=\{openEdit\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openEdit(); }}");
content = content.replace(/onPress=\{handleCall\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleCall(); }}");
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('WorkBuilder', \{ customerId \}\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkBuilder', { customerId }); }}");
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('WorkDetails', \{ workId: work\._id \}\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkDetails', { workId: work._id }); }}");
content = content.replace(/onPress=\{handleDelete\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleDelete(); }}");
content = content.replace(/onPress=\{\(\) => setModalVisible\(false\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setModalVisible(false); }}");
content = content.replace(/onPress=\{handleSave\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleSave(); }}");

// Add empty state for works
content = content.replace(
  /<Text style=\{styles\.emptyText\}>No works recorded yet\.<\/Text>/,
  `<Ionicons name="document-text-outline" size={48} color={theme.colors.border} style={{ marginBottom: 12 }} />\n                <Text style={styles.emptyText}>No works recorded yet.</Text>`
);

fs.writeFileSync(file, content, 'utf8');
console.log('CustomerDetailsScreen fixed');
