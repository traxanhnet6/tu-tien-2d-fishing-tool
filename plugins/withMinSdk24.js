// Config plugin: MediaPipe Tasks Vision 0.10.21 requires minSdkVersion 24,
// Expo SDK 51 default is 23 -> set android.minSdkVersion=24 in gradle.properties
// (the generated root build.gradle reads findProperty('android.minSdkVersion')).
const { withGradleProperties } = require('expo/config-plugins');

module.exports = function withMinSdk24(config) {
  return withGradleProperties(config, (cfg) => {
    const existing = cfg.modResults.find(
      (item) => item.type === 'property' && item.key === 'android.minSdkVersion'
    );
    if (existing) {
      existing.value = '24';
    } else {
      cfg.modResults.push({ type: 'property', key: 'android.minSdkVersion', value: '24' });
    }
    return cfg;
  });
};
