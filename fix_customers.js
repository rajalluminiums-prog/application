const fs = require('fs');
let file = 'd:/crewvia-works/ra/apps/mobile/src/screens/CustomerListScreen.tsx';
let content = fs.readFileSync(file, 'utf8');

// Haptics
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('CustomerDetails', \{ customerId: item\._id \}\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('CustomerDetails', { customerId: item._id }); }}");
content = content.replace(/onPress=\{\(\) => navigation\.goBack\(\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.goBack(); }}");
content = content.replace(/onPress=\{\(\) => setSearchQuery\(''\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSearchQuery(''); }}");
content = content.replace(/onPress=\{handleSortChange\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleSortChange(); }}");
content = content.replace(/onPress=\{\(\) => openModal\(\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openModal(); }}");
content = content.replace(/onPress=\{\(\) => setModalVisible\(false\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setModalVisible(false); }}");
// handleSave already has ActivityIndicator check in render, but let's wrap it
content = content.replace(/onPress=\{handleSave\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleSave(); }}");

// Error state
content = content.replace(
  /\{isLoading && !isRefetching \? \(\n\s*<ActivityIndicator size="large" color=\{theme\.colors\.primary\} style=\{\{ marginTop: 40 \}\} \/>\n\s*\) : \(/,
  `{isLoading && !isRefetching ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : isError ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', marginTop: 40 }}>
          <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
          <Text style={{ color: theme.colors.error, marginTop: 8, fontSize: 16 }}>Failed to load customers.</Text>
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} style={{ marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: theme.colors.primary, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.surface, fontWeight: '700' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (`
);

// Empty States - Already has Ionicons people-outline in ListEmptyComponent, so it's good!

fs.writeFileSync(file, content, 'utf8');
console.log('CustomerListScreen fixed');
