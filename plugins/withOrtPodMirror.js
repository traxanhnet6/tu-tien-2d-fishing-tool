// ONNX Runtime iOS pods: download.onnxruntime.ai is down (since 2026-11-20,
// serves a *.azureedge.net cert + 404). Use local podspecs pointing at the
// BasedHardware/Omi mirror of the 1.23.0 pod archives (sha256 verified
// against the mirror's published hashes; contents rebuilt from two
// independent CocoaPods caches). ORT 1.23.0 needs iOS 15.1+, so also raise
// the app deployment target.
const { withPodfile, withPodfileProperties } = require('@expo/config-plugins');

module.exports = (config) => {
  config = withPodfileProperties(config, (config) => {
    config.modResults['ios.deploymentTarget'] = '15.1';
    return config;
  });
  config = withPodfile(config, (config) => {
    const marker = 'use_expo_modules!';
    const inject = [
      "  pod 'onnxruntime-c', :podspec => '../podspecs/onnxruntime-c.podspec.json'",
      "  pod 'onnxruntime-objc', :podspec => '../podspecs/onnxruntime-objc.podspec.json'",
    ].join('\n');
    if (!config.modResults.contents.includes('onnxruntime-objc')) {
      config.modResults.contents = config.modResults.contents.replace(
        marker,
        marker + '\n' + inject
      );
    }
    return config;
  });
  return config;
};
