// ─────────────────────────────────────────────────────────────────────────────
// Babel Config — Required for Expo + Reanimated
// ─────────────────────────────────────────────────────────────────────────────

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
