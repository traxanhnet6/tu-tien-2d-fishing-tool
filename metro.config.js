// Metro config: them duoi tep mo hinh (.onnx, .task) vao asset de dong goi trong app.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('onnx', 'task');

module.exports = config;
