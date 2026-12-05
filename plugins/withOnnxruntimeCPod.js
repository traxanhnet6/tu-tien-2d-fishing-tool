// Config plugin: download.onnxruntime.ai (nguon pod onnxruntime-c chinh thuc)
// hong chung chi TLS + 404 tu 2026-11-20, repo microsoft/onnxruntime cung 404.
// Dung ban mirror cong dong Ruut-Labs/onnxruntime-binaries (sha256
// f7100a992d2a8135168c8afd831e6a58b465349101982aa58b3e11d36e600b54, trung
// khop pin doc lap cua BasedHardware/Omi) qua podspec trong vendor/.
const { withDangerousMod } = require('expo/config-plugins');
const generateCode = require('@expo/config-plugins/build/utils/generateCode');
const path = require('path');
const fs = require('fs');

module.exports = function withOnnxruntimeCPod(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const podFilePath = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      const contents = fs.readFileSync(podFilePath, { encoding: 'utf-8' });
      const updated = generateCode.mergeContents({
        src: contents,
        newSrc: "  pod 'onnxruntime-c', :podspec => '../vendor/onnxruntime-c.podspec.json'",
        tag: 'onnxruntime-c-mirror',
        anchor: /^target.+do$/,
        offset: 1,
        comment: '  # onnxruntime-c mirror (download.onnxruntime.ai hong)',
      }).contents;
      fs.writeFileSync(podFilePath, updated);
      return cfg;
    },
  ]);
};
