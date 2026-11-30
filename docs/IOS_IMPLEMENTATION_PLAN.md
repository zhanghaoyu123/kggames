# KG iOS v0.0.3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 整理最新横版玩家端和对应代理端的 iOS 源码，提交并推送两个原有仓库的 v0.0.3 分支。

**Architecture:** 玩家端保留 Cocos 2.4.3 JSB 架构，补全 Objective-C++ 原生桥接和 WKWebView 客服；代理端保留 Creator 2.4.7 业务源码，使用本地 HTTP 资源承载和反向代理明确维持网页同源请求。构建脚本将原生适配接入生成工程，输出构建或签名失败的明确原因。

**Tech Stack:** Cocos Creator 2.4.3 / 2.4.7、Objective-C / Objective-C++、UIKit、WebKit、Network、Python 3.9+、Xcode、Git LFS。

**Spec:** E:/运维项目/docs/superpowers/specs/2026-10-29-kg-ios-v003-design.md

## Global Constraints

- 原始 main 保持不变；仅提交和推送 v0.0.3，不强制推送、不部署服务。
- 玩家端采用 Creator 2.4.3；代理端业务采用 Creator 2.4.7。
- 不提交证书、私钥、密码、描述文件、APK/IPA 或生成缓存。
- 以实际最新安卓提交及本地修改为基准，记录来源版本与文件清单。
- 没有 Mac 时不声称完成 Xcode 编译、可安装 IPA 或 iPhone 功能验收。
- 旧版 Creator 运行环境必须先探测；自动构建失败应停止，不用占位产物冒充成功。

## Review Focus

- 客服跳转或媒体授权来源不匹配时拒绝，不能泄露带签名的 URL。
- 关闭客服、取消文件选择或切换后台时清理回调和音频授权状态。
- 代理端本地页面相对请求、HTTP Cookie 和 WebSocket 使用现行后台地址，不误发到静态目录。
- 生成工程模板发生变化、资源为 LFS 指针或 Creator 版本错误时阻止构建。
- 推送前存在远程 v0.0.3 新提交时先合并核查，不覆盖他人工作。

## Task 1: 确定来源、工作目录和分支

**Files:**
- 创建 E:/运维项目/KG-iOS-v0.0.3-20261029/kg-ios 本地工作副本。
- 创建 E:/运维项目/KG-iOS-v0.0.3-20261029/kg-agent-ios 本地工作副本。
- 创建每个仓库 docs/ios-source-baseline.json。

**Interfaces:** 来源记录包含 source_repo、source_commit、variant、creator_version、dirty_paths、files_sha256 和 verification。

- [ ] 使用只读 Git 命令核对本地来源与 origin/v0.0.3，核对近期未提交修改，避免沿用过时同步目录。
- [ ] 在可写工作目录准备独立副本，不改变 E:/game/kg/kg-source 下原始 main。保留原有 Codeup origin 和历史；如需额外文件访问通过权限机制处理。
- [ ] 已存在 v0.0.3 时从远程该分支继续；不存在时由各自 main 创建 v0.0.3。禁止 force push。
- [ ] 同步玩家横版 assets、settings、project.json、必要模板和 KG 图标；代理同步业务源码、配置及专用图标。保留原始来源清单。
- [ ] 创建 test_source_manifest.py，验证平台适配以外文件的 SHA256 与来源一致，缺失实体 LFS 文件时报错。

```python
def is_lfs_pointer(path):
    with path.open('rb') as stream:
        return stream.read(64).startswith(b'version https://git-lfs.github.com/spec/v1')

def test_pointer_is_not_a_resource(tmp_path):
    resource = tmp_path / 'icon.png'
    resource.write_bytes(b'version https://git-lfs.github.com/spec/v1\n')
    assert is_lfs_pointer(resource)
```

- [ ] 运行 `python -m unittest discover -s tests -p "test_source*.py" -v`，审查并提交来源同步。

## Task 2: 玩家端原生桥接和方向控制

**Files:**
- 创建 ios/native/GameInterface.h、GameInterface.mm。
- 创建 ios/native/KGOrientation.h、KGOrientation.mm。
- 修改 assets/_script/NativeMgr.js 的平台适配分支。
- 创建 tests/test_bridge_contract.py。

**Interfaces:** GameInterface 暴露 `+copy:`、`+deviceCode`、`+getAgentUid`、`+saveFileToPhoto:`、`+openYXD:`、`+stopYXD`；保留 `AppController +setOrientation:` 调用契约，实际行为由方向控制单元负责。

- [ ] 先编写契约测试，枚举业务实际调用的 selector 与参数个数，检查本地路径校验和桥接线程切换，记录测试失败。
- [ ] 实现复制、持久化设备标识、代理 UID 回调和图片保存；仅读取允许的本地文件，照片权限拒绝时给出失败反馈。UID 回调使用与安卓当前实现相同的业务语义。
- [ ] 使用 Cocos 2.4.3 实际头文件确认脚本引擎回调 API；不能凭其他版本接口拼接。UI 操作回主线程，JavaScript 回调回引擎线程。
- [ ] 支持横版大厅和竖版游戏的方向切换、系统安全区及旋转期间重复请求；现代 iOS 采用公开方向 API，旧系统使用公开回退路径。
- [ ] 对 openYXD/stopYXD 查找真实调用和安卓实际实现，接入等价业务路径；如安卓依赖本身缺失，明确列出并修复实际使用路径，不能放空实现当作完成。
- [ ] 运行 `python -m unittest discover -s tests -p "test_bridge*.py" -v`；检查引用和异常路径后提交。

## Task 3: 玩家端客服和游戏返回流程

**Files:**
- 修改 assets/_script/Service.js 的 iOS 分支。
- 创建 ios/native/KGSupportPolicy.h、KGSupportPolicy.mm。
- 创建 ios/native/KGSupportViewController.h、KGSupportViewController.mm。
- 创建 tests/test_support_policy.py。

**Interfaces:** `GameInterface +openSupport:` 接收 JSON 字符串，字段为 url、origin、name、description；成功显示 WKWebView 模态窗口，关闭返回游戏，不把原生执行能力暴露给网页。

- [ ] 先覆盖允许 HTTPS 同源、默认端口、userinfo、空白控制字符、错误域名、认证失败禁止原地重试等输入。
- [ ] 复用安卓 Service.js 的入口请求与未读业务，仅增加 iOS 呈现分支，不使用系统浏览器替代包内客服。
- [ ] 实现返回游戏、加载失败页、HTTP 状态处理、TLS 验证失败、重新连接；不记录 query、票据、Cookie 或响应正文。
- [ ] 实现键盘避让、横竖屏布局、文件选择和可信来源的麦克风授权；导航离开可信域、页面关闭或后台切换时取消待处理操作。
- [ ] 核对游戏关闭和回收等待行为来自同一份业务代码；iOS 没有 Android 返回键，保留应用内返回确认，不使用 exit 或私有 API 退出进程。
- [ ] 运行 `python -m unittest discover -s tests -p "test_support*.py" -v`，记录仍需真机验证的录音、上传、键盘与旋转项并提交。

## Task 4: 代理端 WKWebView 与本地同源资源

**Files:**
- 创建 ios/Agent/AppDelegate.m、AgentViewController.m、Info.plist。
- 创建 ios/Agent/KGAgentServer.h、KGAgentServer.m。
- 创建 tools/prepare-ios-agent.py、tests/test_agent_routes.py。

**Interfaces:** 本地服务器只绑定 loopback 随机端口，`/__kg_agent_app__/` 返回包内资源；`/backend/` 代理现行后台 HTTP 请求；WebSocket 根据导出代码的实际构造方式明确定位远程 `/ws`。业务脚本不暴露任意代理目标。

- [ ] 先核对代理导出代码的 API、Cookie、WebSocket 和热更新配置；测试本地静态资源缺失、越界路径、编码穿越及未允许 API 路径。
- [ ] 实现只读静态响应和限定远程 host/port 的 HTTP 转发；保留 POST body、Content-Type、响应状态与必要 Cookie，禁止转发 hop-by-hop header 和任意上游地址。
- [ ] 请求解析需限制 header/body 大小和超时，处理 Content-Length；不支持的编码明确拒绝，连接关闭时释放任务。
- [ ] 明确处理后台返回重定向和 Cookie domain/path，避免登录态丢失或页面导航到远程站点。
- [ ] WKWebView 使用持久存储，只允许本地页面导航，保持既有接口和无地址栏体验，配套必要且范围受限的网络例外设置。
- [ ] 用 Creator 2.4.7 导出 web-mobile，准备脚本关闭调试帧率、关闭旧热更新、复制资源，并生成 iOS 图标目录。源码使用原始业务素材，不提交生成网页缓存。
- [ ] 运行 `python -m unittest discover -s tests -p "test_agent*.py" -v`；在 Windows 可行范围验证网页启动和接口地址，网络运行验证缺失时明确记录并提交。

## Task 5: 可重复生成、构建与云端入口

**Files:**
- 每个仓库创建 tools/build-ios.py、tools/validate-ios.py。
- 玩家仓库创建 tools/prepare-ios-project.py。
- 代理仓库创建 tools/generate-ios-project.py。
- 每个仓库创建 codemagic.yaml、ios/ExportOptions.example.plist。
- 创建 tests/test_build_inputs.py。

**Interfaces:** `build-ios.py --creator-exe PATH --configuration Debug|Release --unsigned`；签名构建从环境读取 team 和描述文件名称，默认不尝试分发签名。`validate-ios.py` 在 Windows 可以执行，检查源文件、selector、版本、路径和资源。

- [ ] 先测试 Creator 版本错误、缺失 Xcode、输出目录越界、导出结构不匹配、未提供签名配置，确保非零退出且不产生成功标记。
- [ ] 玩家调用 Creator iOS 导出，再将原生适配加入 PBX 工程、framework 和 Info.plist；修改使用解析库或带数量断言的锚点，不对未知模板盲目替换。
- [ ] 检查 Creator 2.4.x 导出是否依赖 Python 2；构建脚本将检测结果和安装要求写清，环境不支持时停止。
- [ ] 代理生成独立 Xcode 工程，把准备后的 Web 目录作为 bundle 资源加入，固定 v0.0.3 版本及可配置 Bundle ID。
- [ ] 云配置从 `COCOS_CREATOR_PATH` 和平台加密环境变量读取配置，校验版本后构建。旧 Creator 无可用安装地址时要求受控输入，不写未经验证的下载 URL。
- [ ] 签名模式从临时钥匙串导入 P12，在结束时清理。配置密码不输出到日志，不在脚本命令行明文暴露。
- [ ] 运行 `python -m unittest discover -s tests -p "test_build*.py" -v` 及 `python tools/validate-ios.py`，审查云配置后提交。

## Task 6: 文档、检查、提交和远程推送

**Files:** 每个仓库 README.md、docs/IOS_PARITY.md、docs/IOS_VERIFICATION.json。

**Interfaces:** 每项功能记录 source、implementation、static_check、xcode_build、device_test；未执行状态统一为 not_run，并写原因。

- [ ] 逐项列出玩家游戏、回收、客服、图片/录音/上传和代理操作的对照，明确 Android 返回键与 iOS 生命周期差异。
- [ ] 编写 Mac/云构建操作、签名材料、安全配置、IPA 输出和未验收事项，不把源码整理称作已完成真机功能等价。
- [ ] 运行 `python -m unittest discover -s tests -v`、`python tools/validate-ios.py`、`git diff --check`，检查 LFS 实体和敏感文件排除。
- [ ] 人工审查线程、内存管理、代理请求边界、Xcode 资源引用和保留历史的提交范围；发现问题修复后重跑相关检查。
- [ ] 推送前 fetch 检查远程分支更新；本地提交后执行 `git push origin v0.0.3`，不强制推送。需要联网或仓库权限时走工具审批机制。
- [ ] 使用 `git ls-remote origin refs/heads/v0.0.3` 核对远程 SHA 等于本地 HEAD，保存交付结果。只报告实际成功的推送和验证。

## 当前执行边界

本文件为实施前批准的计划快照。当前执行结果见 IOS_VERIFICATION.json 和 IOS_PARITY.md；macOS/Xcode/iPhone 验证仍标为 not_run。本次不创建下载网站、不上传 IPA、不部署后台。
