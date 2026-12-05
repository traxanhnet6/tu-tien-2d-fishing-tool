// Nâng minSdkVersion lên 24 (ONNX Runtime Android yêu cầu API 24+).
const { withProjectBuildGradle } = require('@expo/config-plugins');

module.exports = function withMinSdk24(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy') {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /minSdkVersion\s*=\s*\d+/,
        'minSdkVersion = 24'
      );
    }
    return cfg;
  });
};
