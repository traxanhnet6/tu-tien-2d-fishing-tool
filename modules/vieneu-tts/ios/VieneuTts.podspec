Pod::Spec.new do |s|
  s.name           = 'VieneuTts'
  s.version        = '1.0.0'
  s.summary        = 'VieNeu v3 Nano offline TTS (sea-g2p Rust + ONNX Runtime)'
  s.description    = 'Offline Vietnamese TTS with VieNeu v3 Nano ONNX graphs and sea-g2p phonemizer.'
  s.homepage       = 'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool'
  s.license        = { :type => 'MIT' }
  s.author         = 'traxanhnet'
  s.platforms      = { :ios => '13.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.swift_version  = '5.4'

  s.dependency 'ExpoModulesCore'
  s.dependency 'MicrosoftOnnxRuntime', '1.20.0'

  s.source_files = '*.swift'
  s.vendored_libraries = 'lib/libsea_g2p_rs.a'
  s.frameworks = 'Security', 'SystemConfiguration'
  s.resources = ['../assets/constants.bin', '../assets/vocab.json', '../assets/voices/*']
  s.pod_target_xcconfig = {
    'OTHER_LDFLAGS' => '-lc++',
    'DEFINES_MODULE' => 'YES',
  }
end
