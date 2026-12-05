Pod::Spec.new do |s|
  s.name           = 'VideoEncoder'
  s.version        = '1.0.0'
  s.summary        = 'Encode JPEG frames + WAV segments to MP4 (iOS AVAssetWriter)'
  s.description    = 'Offline MP4 encoding with H.264 video and AAC audio.'
  s.homepage       = 'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool'
  s.license        = { :type => 'MIT' }
  s.author         = 'traxanhnet'
  s.platforms      = { :ios => '13.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.swift_version  = '5.4'
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
