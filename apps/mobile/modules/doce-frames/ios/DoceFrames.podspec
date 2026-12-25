Pod::Spec.new do |s|
  s.name           = 'DoceFrames'
  s.version        = '1.0.0'
  s.summary        = 'Reads single frames of a video as pixels'
  s.homepage       = 'https://github.com/DiegoFranciscoG/doce'
  s.license        = { :type => 'MIT' }
  s.author         = 'Diego Francisco Granda Zhingre'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,swift}'
end
