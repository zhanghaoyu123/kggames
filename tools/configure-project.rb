# Pinned through Gemfile. Uses the PBX object model rather than textual UUID substitutions.
require 'xcodeproj'
require 'pathname'

path, mode = ARGV
abort 'usage: configure-project.rb PROJECT player|agent' unless path && %w[player agent].include?(mode)
if mode == 'player'
  project = Xcodeproj::Project.open(path)
  candidates = project.targets.select { |t| t.product_type == 'com.apple.product-type.application' && t.platform_name == :ios }
  abort 'Expected exactly one iOS application target' unless candidates.length == 1
  target = candidates.first
  base = File.dirname(path)
  group = project.main_group.find_subpath('KG', true)
  Dir[File.join(base, 'ios/KG/*')].sort.each do |file|
    ref = project.files.find { |r| r.real_path.to_s == file } || group.new_file(file)
    if %w[.m .mm].include?(File.extname(file)) && !target.source_build_phase.files_references.include?(ref)
      build = target.source_build_phase.add_file_reference(ref)
      build.settings = { 'COMPILER_FLAGS' => '-fobjc-arc' }
    end
  end
  assets = File.join(base, 'ios/KGAssets.xcassets')
  ref = project.files.find { |r| r.real_path.to_s == assets } || group.new_file(assets)
  target.resources_build_phase.add_file_reference(ref) unless target.resources_build_phase.files_references.include?(ref)
  %w[WebKit Photos PhotosUI AVFoundation].each { |name| target.add_system_framework(name) }
  target.build_configurations.each do |config|
    config.build_settings['HEADER_SEARCH_PATHS'] = Array(config.build_settings['HEADER_SEARCH_PATHS']) + ['$(inherited)', '$(SRCROOT)/ios/KG']
  end
else
  project = Xcodeproj::Project.new(path)
  target = project.new_target(:application, 'KGAgent', :ios, '15.0')
  root = File.expand_path('../Agent', File.dirname(path))
  group = project.main_group.new_group('Agent', root)
  Dir[File.join(root, '*.{m,h}')].sort.each do |file|
    ref = group.new_file(file)
    target.source_build_phase.add_file_reference(ref) if File.extname(file) == '.m'
  end
  web = group.new_file(File.join(root, 'Web'))
  web.last_known_file_type = 'folder'
  target.resources_build_phase.add_file_reference(web)
  assets = project.main_group.new_file(File.expand_path('../Assets.xcassets', File.dirname(path)))
  target.resources_build_phase.add_file_reference(assets)
  %w[UIKit Foundation WebKit].each { |name| target.add_system_framework(name) }
  target.build_configurations.each do |config|
    config.build_settings['INFOPLIST_FILE'] = '../Agent/Info.plist'
    config.build_settings['CLANG_ENABLE_OBJC_ARC'] = 'YES'
  end
end

# Native policy/network tests are separate from the old Creator engine.
tests_name = mode == 'player' ? 'KGPlayerNativeTests' : 'KGAgentNativeTests'
tests = project.targets.find { |item| item.name == tests_name } || project.new_target(:unit_test_bundle, tests_name, :ios, '15.0')
repo_root = ENV.fetch('KG_REPO_ROOT', File.expand_path('..', __dir__))
test_group = project.main_group.find_subpath(tests_name, true)
sources = if mode == 'player'
  [File.join(repo_root, 'ios/tests/KGSupportPolicyTests.mm'), File.join(repo_root, 'ios/native/KGSupportPolicy.mm')]
else
  [File.join(repo_root, 'ios/tests/KGAgentServerTests.m'), File.join(repo_root, 'ios/Agent/KGAgentServer.m')]
end
sources.each do |file|
  ref = project.files.find { |r| r.real_path.to_s == file } || test_group.new_file(file)
  tests.source_build_phase.add_file_reference(ref) unless tests.source_build_phase.files_references.include?(ref)
end
tests.build_configurations.each do |config|
  config.build_settings['CLANG_ENABLE_OBJC_ARC'] = 'YES'
  config.build_settings['HEADER_SEARCH_PATHS'] = [File.join(repo_root, 'ios/native'), File.join(repo_root, 'ios/Agent')]
  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = "com.kg.tests.#{mode}"
  config.build_settings['GENERATE_INFOPLIST_FILE'] = 'YES'
  config.build_settings['CODE_SIGNING_ALLOWED'] = 'NO'
end

target.build_configurations.each do |config|
  settings = config.build_settings
  settings['PRODUCT_BUNDLE_IDENTIFIER'] = ENV.fetch('IOS_BUNDLE_ID', mode == 'player' ? 'com.kg.landscape.ios' : 'com.kg.agent.ios')
  settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
  settings['MARKETING_VERSION'] = '0.1.0'
  settings['CURRENT_PROJECT_VERSION'] = '173'
  settings['ASSETCATALOG_COMPILER_APPICON_NAME'] = mode == 'player' ? 'KGAppIcon' : 'AppIcon'
  settings['ENABLE_BITCODE'] = 'NO'
  settings['TARGETED_DEVICE_FAMILY'] = '1,2'
  settings['CODE_SIGN_STYLE'] = 'Manual'
  settings['DEVELOPMENT_TEAM'] = ENV['IOS_TEAM_ID'] if ENV['IOS_TEAM_ID']
  settings['PROVISIONING_PROFILE_SPECIFIER'] = ENV['IOS_PROFILE_NAME'] if ENV['IOS_PROFILE_NAME']
  settings['CODE_SIGN_IDENTITY'] = ENV['IOS_SIGN_IDENTITY'] if ENV['IOS_SIGN_IDENTITY']
end
project.save
Xcodeproj::XCScheme.new.tap do |scheme|
  scheme.add_build_target(target)
  scheme.set_launch_target(target)
  scheme.save_as(path, target.name, true)
end
Xcodeproj::XCScheme.new.tap do |scheme|
  scheme.add_build_target(tests)
  scheme.add_test_target(tests)
  scheme.save_as(path, tests_name, true)
end
puts target.name
