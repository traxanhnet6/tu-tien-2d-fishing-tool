// Config plugin: onnxruntime-c 1.24.2 (ban mirror) yeu cau iOS >= 15.1,
// mac dinh Expo SDK 51 la 13.4 -> nang ios.deploymentTarget len 15.1.
const { withPodfileProperties } = require('expo/config-plugins');

module.exports = function withIosDeploymentTarget151(config) {
  return withPodfileProperties(config, (cfg) => {
    cfg.modResults['ios.deploymentTarget'] = '15.1';
    return cfg;
  });
};
