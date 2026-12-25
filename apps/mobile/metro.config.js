const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
// The models travel inside the phone apps as plain files.
config.resolver.assetExts.push('onnx')
module.exports = config
