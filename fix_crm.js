const fs = require('fs');
let file = 'd:/crewvia-works/ra/apps/mobile/src/screens/CRMDashboardScreen.tsx';
let content = fs.readFileSync(file, 'utf8');

// Haptics
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('WorkList'\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkList'); }}");
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('CustomerList'\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('CustomerList'); }}");
content = content.replace(/onPress=\{\(\) => navigation\.navigate\('CustomerDetails', \{ customerId: customer\._id \}\)\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('CustomerDetails', { customerId: customer._id }); }}");
content = content.replace(/onPress=\{logout\}/g, "onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); logout(); }}");

// Error state
content = content.replace(
  /const \{ data: stats, isLoading, refetch, isRefetching \} = useDashboardStats\(\);/,
  "const { data: stats, isLoading, isError, refetch, isRefetching } = useDashboardStats();"
);

content = content.replace(
  /\{isLoading && !isRefetching \? \(\n\s*<ActivityIndicator size="large" color=\{theme\.colors\.primary\} style=\{\{ marginTop: 40 \}\} \/>\n\s*\) : \(/,
  `{isLoading && !isRefetching ? (
          <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
        ) : isError ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', marginTop: 40 }}>
            <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
            <Text style={{ color: theme.colors.error, marginTop: 8, fontSize: 16 }}>Failed to load dashboard data.</Text>
            <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} style={{ marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: theme.colors.primary, borderRadius: 12 }}>
              <Text style={{ color: theme.colors.surface, fontWeight: '700' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (`
);

// Empty States
content = content.replace(
  /<Text style=\{styles\.emptyText\}>No customers found\.<\/Text>/,
  `<Ionicons name="people-outline" size={48} color={theme.colors.border} style={{ marginBottom: 12 }} />\n                  <Text style={styles.emptyText}>No customers found.</Text>`
);

content = content.replace(
  /<Text style=\{styles\.emptyText\}>No upcoming deadlines\.<\/Text>/,
  `<Ionicons name="calendar-outline" size={48} color={theme.colors.border} style={{ marginBottom: 12 }} />\n                  <Text style={styles.emptyText}>No upcoming deadlines.</Text>`
);

fs.writeFileSync(file, content, 'utf8');
console.log('CRMDashboardScreen fixed');
