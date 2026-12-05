// Expo SDK 51 template reads minSdk from gradle property android.minSdkVersion
// (fallback '23' in android/build.gradle). ONNX Runtime Android needs API 24+,
// so set the property to 24. Regex fallback covers older templates.
const { withGradleProperties, withProjectBuildGradle } = require('@expo/config-plugins');

module.exports = (config) => {
  config = withGradleProperties(config, (config) => {
    const existing = config.modResults.find(
      (item) => item.type === 'property' && item.key === 'android.minSdkVersion'
    );
    if (existing) {
      existing.value = '24';
    } else {
      config.modResults.push({ type: 'property', key: 'android.minSdkVersion', value: '24' });
    }
    return config;
  });
  config = withProjectBuildGradle(config, (config) => {
    config.modResults.contents = config.modResults.contents
      .replace(/android\.minSdkVersion'\) \?: '\d+'/, "android.minSdkVersion') ?: '24'")
      .replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 24');
    return config;
  });
  return config;
};
