const fs = require('fs');
let file = 'd:/crewvia-works/ra/apps/mobile/src/screens/WorkListScreen.tsx';
let content = fs.readFileSync(file, 'utf8');

// Haptics
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('WorkDetails', \{ workId: item\._id \}\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkDetails', { workId: item._id }); }}");
content = content.replace(/onPress=\{\(\) => navigation\.goBack\(\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.goBack(); }}");
content = content.replace(/onPress=\{\(\) => setSearchQuery\(''\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSearchQuery(''); }}");

// Error state (need to extract isError first from useWorks)
content = content.replace(
  /const \{ data: works, isLoading, refetch, isRefetching \} = useWorks\(searchQuery, activeFilter\);/,
  "const { data: works, isLoading, isError, refetch, isRefetching } = useWorks(searchQuery, activeFilter);"
);

content = content.replace(
  /\{isLoading && !isRefetching \? \(\n\s*<ActivityIndicator size="large" color=\{theme\.colors\.primary\} style=\{\{ marginTop: 40 \}\} \/>\n\s*\) : \(/,
  `{isLoading && !isRefetching ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : isError ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', marginTop: 40 }}>
          <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
          <Text style={{ color: theme.colors.error, marginTop: 8, fontSize: 16 }}>Failed to load works.</Text>
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} style={{ marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: theme.colors.primary, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.surface, fontWeight: '700' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (`
);

fs.writeFileSync(file, content, 'utf8');
console.log('WorkListScreen fixed');
