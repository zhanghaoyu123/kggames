# KG 横版玩家 iOS v0.1.0

来源为横版 Android v0.1.0，使用与现用业务匹配的 Cocos Creator **2.4.3**。默认包名 `com.kg.landscape.ios`，应用名称 KG横版，使用统一 KG 游戏图标。

- 根目录 `assets/`、`settings/`：横版玩家 Cocos 工程，不包含竖版副本。
- `ios/native/`：Objective-C++ 桥接、旋转和包内客服窗口。
- `tools/prepare-ios-project.py`：将适配接入 Creator 导出的 Xcode 工程，未知模板会停止。
- `ios/tests/`：客服 URL 和过期票据处理的原生 XCTest。

继承横版登录、大厅、游戏接入、余额回收、未读提示和客服入口代码。iOS 原生实现复制、持久化设备标识、代理 UID 回调、相册保存、方向请求及 WKWebView 客服；具体差异和未验证项见功能对照。

原安卓基线未集成防护 SDK，`Config.use_dun=false`；iOS 不伪造防护连接，误开启时提示未集成。玩家引擎模板沿用多个游戏 HTTP/WS 入口，测试配置保留传输兼容例外，客服仍强制 HTTPS 同源和系统 TLS 校验。正式发布前需要结合实际游戏域名收敛网络配置。

```text
node tests/service.test.cjs
```

## 构建前提

本次在 Windows 整理源码，尚未运行 Xcode 编译、签名导出或 iPhone 测试。源码检查通过不等于原生功能已通过验收。

- Mac 或云端 macOS，完整 Xcode 和可用 iOS SDK。
- 对应旧版 Creator 的 macOS 安装包；Apple Silicon 环境还要确认 Intel 版本的 Rosetta 兼容性。
- Python 3.9+、Ruby/Bundler，执行 `bundle install` 安装固定的 xcodeproj 1.27.0。
- 克隆前安装 Git LFS，克隆后执行 `git lfs install`、`git lfs pull`。
- 默认最低 iOS 15.0；旧版 Creator 与当前 Xcode 的兼容性须以首次云构建结果为准。

## 当前机器可以执行的检查

```text
python -m unittest discover -s tests -v
python tools/validate-ios.py
```

Node.js 行为测试见下方。Python 检查包括来源文件 SHA256、LFS 实体、输出路径边界、版本识别和模板补丁契约；不能执行 UIKit/WebKit。`ios/tests/` 另有原生 XCTest，可在 Mac 上通过 `--native-tests` 执行。

## macOS 编译

```bash
bundle install
python3 tools/build-ios.py --creator-exe /path/to/CocosCreator.app/Contents/MacOS/CocosCreator --unsigned --native-tests
```

去掉 `--native-tests` 可只编译应用；加 `--prepare-only` 可只生成并配置 Xcode 工程。`--skip-export` 仅用于已存在、与当前源码对应的导出；代理端脚本会拒绝没有 iOS 路由标记的旧导出。

无签名构建输出在 `DerivedData/Build/Products/Release-iphoneos/`，不能直接在 iPhone 安装。旧 Creator 的项目生成工具可能依赖旧版 Python；若 Creator 导出失败，先根据构建日志解决版本依赖，不能用安卓运行库替代。

## 签名和 IPA

通过云平台加密签名配置或 Mac 钥匙串导入合法证书及其私钥，并安装匹配的描述文件。构建脚本不在仓库保存或自动索取这些凭据。

环境变量：`IOS_TEAM_ID`、`IOS_PROFILE_NAME`、`IOS_SIGN_IDENTITY`、`IOS_EXPORT_OPTIONS`；如需自定义包名，在生成工程前设置 `IOS_BUNDLE_ID`。ExportOptions 由 `ios/ExportOptions.example.plist` 复制到仓库外填写；示例不是可直接使用的签名配置，导出 method 应与实际 Xcode 版本及分发类型匹配。

```bash
python3 tools/build-ios.py --creator-exe /path/to/CocosCreator.app/Contents/MacOS/CocosCreator
```

签名成功后的 IPA 位于 `output/ipa/`。Ad Hoc 描述文件必须包含各测试手机 UDID。证书、P12 密码、描述文件、ExportOptions 实际配置和私钥均不提交。下载网站部署和安装包发布不属于本次源码交付。

## Codemagic 云构建

仓库提供 `codemagic.yaml` 的无签名构建入口。在个人账号连接有权限的私有仓库，创建 `kg_ios_build` 环境组，配置加密变量 `CREATOR_INSTALLER_URL`（对应版本 macOS ZIP/DMG 的 HTTPS 地址）和 `CREATOR_INSTALLER_SHA256`。安装脚本先校验 SHA256，不打印私有下载链接。支持镜像目录包含一个 Creator app 的 DMG 或 ZIP；其他布局明确失败。

配置不包含未经验证的旧版安装包下载地址，也不代表已经在 Codemagic 跑通。应用签名需要另外配置平台证书/钥匙串和上述变量。首次云构建可能暴露旧引擎、Python、Rosetta 或 Xcode SDK 兼容问题，应按实际日志处理。

## 版本和来源

`main` 保持原始归档；当前改动位于 `v0.1.0`。`docs/ios-source-baseline.json` 记录安卓来源提交和逐文件 SHA256；`docs/IOS_PARITY.md` 记录平台差异；`docs/IOS_VERIFICATION.json` 记录实际验证范围。


## 2026-12-02 同步

已同步最新六卡片充值目录、精简搜索框、账户变动账单、登录连接提示，以及大厅入口与两侧按钮比例。iOS 原生侧增加聊天/游戏状态栏切换、安全区域布局、系统相册和相机选择；图片统一规范为 JPEG 后使用原上传接口。客服使用蓝金主题和较大点击区域，传入订单引用以便发送订单卡片。打包版本统一为 0.1.0 / 173。

Windows 的 JavaScript、Python 与源文件校验通过不代表 Objective-C++ 编译或真机验收。仍需使用 macOS/Xcode 编译并验证刘海屏、权限拒绝、取消选图、拍照、键盘和横竖屏恢复。聊天图片“保存到相册”的远程下载桥接仍沿用原平台能力，此次新增的是聊天相册/相机发送，不将保存能力声明为已验收。
