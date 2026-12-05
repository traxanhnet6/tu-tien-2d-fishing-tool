Pod::Spec.new do |s|
  s.name           = 'PalmLandmarker'
  s.version        = '0.1.0'
  s.summary        = 'MediaPipe Hand Landmarker (21 diem moc ban tay) cho Kinh Dich Xem Menh'
  s.description    = 'Expo native module boc MediaPipe Tasks Hand Landmarker, che do IMAGE, chay offline tren may.'
  s.license        = 'MIT'
  s.author         = 'Kinh Dich Xem Menh'
  s.homepage       = 'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool'
  s.platforms      = { :ios => '13.4' }
  s.source         = { :git => 'https://github.com/traxanhnet6/tu-tien-2d-fishing-tool.git', :tag => s.version.to_s }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'MediaPipeTasksVision', '0.10.21'

  s.swift_version  = '5.4'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }

  s.source_files = '**/*.{h,m,swift}'
  s.resources = ['**/*.task']
end
