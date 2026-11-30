Pod::Spec.new do |s|
  s.name = 'Morning'
  s.version = '1.0.0'
  s.summary = 'On-device coffee checks and scheduled alarms'
  s.author = 'For Real Labs'
  s.homepage = 'https://github.com/for-real-labs/alarm-clock'
  s.license = 'Proprietary'
  s.source = { :git => 'https://github.com/for-real-labs/alarm-clock.git' }
  s.platform = :ios, '26.0'
  s.swift_version = '5.9'
  s.static_framework = true
  s.source_files = '**/*.swift'
  s.resources = 'chime.wav'
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision', 'AlarmKit', 'ActivityKit', 'AppIntents', 'AVFoundation'
end
