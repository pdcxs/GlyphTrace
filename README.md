# 拾字 · GlyphTrace

> 把会认的字，重新写会。

一款离线优先的手写练字与生词复习应用，支持 **Windows、macOS、Android、iPhone / iPad**，使用 **Tauri 2 + React + Mantine 8** 构建。

![今日习字](docs/preview-home.png)

![复习与自评](docs/preview-review.png)

## 功能

- **自动选词**：从内置的 200 个常用书面词中自动挑出一组（默认 8 个）。这些词日常口语常见，但提笔时未必写得出来。
- **凭记忆手写**：展示拼音、释义与挖空例句，用鼠标、触控笔或手指在双格田字格中书写。支持撤销与清空。
- **先看答案，再自己评判**：不做 OCR、不做笔迹识别。写完点击“显示答案”，对照答案后选择“写对了，下一题”或“没写对，收入生词本”。
- **生词本**：随时把不熟的字收入生词本，也可以从词库中主动挑选。
- **自定义词库**：手动添加词条，或从 JSON / CSV / TSV 批量导入、直接粘贴导入，最多保存 2000 条，参与每日自动选词。
- **记忆曲线**：采用从 10 分钟到 60 天的间隔重复阶梯。每次复习按“忘记了 / 有点模糊 / 记住了”重新安排下次复习时间。
- **学习概览**：今日进度、连续习字天数、未来七天复习量、记忆阶段分布与近 14 天习字足迹。
- **本地持久化**：词库与学习记录保存在本机 WebView 的 `localStorage` 中，不上传任何数据。

## 词库与自定义词条

内置词库从 80 个扩充到 **200 个**，分成人情、心境、言行、世态、风物五类。仍然可以在生词本页面的 **管理词库** 中继续扩展：

![管理词库](docs/preview-custom.png)

- **手动添加**：填写词语、拼音、释义、例句和类别。
- **批量导入**：支持 JSON、CSV、TSV，也可以直接粘贴文本。
- **最少字段**：`word` 和 `pinyin` 两列即可；缺少释义会使用占位释义，缺少例句会自动生成一个包含该词的句子。
- **拼音转换**：支持数字声调，例如 `chang2 yang2` 会自动转成 `cháng yáng`。
- **容量**：最多 2000 条自定义词条；删除词条时会同时清理相关的生词本和复习计划。
- **示例文件**：`examples/custom-words.sample.csv`、`examples/custom-words.sample.json`。

CSV 格式：

```csv
word,pinyin,meaning,example,category
徜徉,cháng yáng,安闲自在地步行。,我们在湖边徜徉了很久。,心境
缱绻,qiǎn quǎn,形容情投意合、难舍难分。,两人相视一笑，情意缱绻。,人情
```

### 网络上可用的词库资源

应用不会在运行时联网下载词典；你可以从这些开放资源整理数据，再导入本应用：

| 资源 | 内容 | 授权与注意 |
| --- | --- | --- |
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | 约 12.5 万词条，简体/繁体、数字声调拼音、英文释义 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，适合作为词语和拼音来源；释义是英文，且没有中文例句，需要自行补充 |
| [jieba 词典](https://github.com/fxsjy/jieba) | 大规模中文词语与词频 | MIT 授权；只有词语和词频，没有拼音、释义和例句 |
| [THUOCL](http://thuocl.thunlp.org/) | 清华开放中文词库，多领域词语与词频 | 官方说明可免费用于研究与商业；需遵守其署名要求。没有拼音和释义 |
| [SUBTLEX-CH](https://lib.ugent.be/en/catalog/pug01:1045459) | 基于影视字幕的中文词频 | 免费供研究使用；若用于商业发布，请先确认授权 |
| [萌典 / 教育部重編國語辭典](https://www.moedict.tw/about) | 繁体中文词条、拼音、释义、例句 | 词典文本版权归台湾教育部，使用与改作范围需按上游说明执行，不能直接当作无限制数据打包 |

本应用的 JSON 导入支持 `simplified`、`pinyin`、`definition` 等 CC-CEDICT 常见字段，并会把数字声调转成带声调拼音，因此可以把 CC-CEDICT 条目整理成 JSON 后直接导入（释义为英文；缺少例句时会生成默认例句）。

《现代汉语词典》等商业词典受版权保护，不适合直接抓取或随应用分发。拾字因此采用“精选内置词库 + 用户导入”的方式；导入的数据只保存在你的本机。

## 技术栈

- Tauri 2（Rust 后端，桌面、Android 与 iOS 共用前端）
- Vite 8 + React 19 + TypeScript
- Mantine 8（主题、布局、通知、Modal 等）
- Tabler Icons
- HTML Canvas 2D 手写笔迹（Pointer Events，支持鼠标 / 触控 / 触控笔）
- Android 端在 `MainActivity` 中处理系统栏、刘海与输入法安全区
- iOS 工程在 macOS 上通过 Tauri iOS 生成，发布未签名 IPA 供个人侧载

## 开发

需要 Node.js 22+、pnpm 与 Rust 工具链。

```bash
pnpm install

# Windows / macOS 桌面
pnpm tauri dev

# Android（需要 Android Studio 或 Android SDK）
pnpm android:dev

# iPhone / iPad（需要 macOS + Xcode）
pnpm tauri ios dev
```

Android 开发环境要求与 Tauri 2.13 模板一致：

| 依赖 | 版本 |
| --- | --- |
| JDK | 25 |
| Android SDK Platform | 37.0 |
| Android NDK | 29 |
| Gradle | 9.9.2（wrapper 已内置） |
| Rust Android targets | `aarch64-linux-android`、`armv7-linux-androideabi`、`i686-linux-android`、`x86_64-linux-android` |

Android 工程位于 `src-tauri/gen/android`，已包含应用图标、中文应用名、安全区处理和签名配置。若修改了 `tauri.conf.json` 的 `identifier`，需要删除 `src-tauri/gen/android` 后重新执行 `pnpm tauri android init`，再恢复签名配置与 `MainActivity` 的安全区代码。

iOS 工程不提交到仓库，首次在 macOS 上执行：

```bash
pnpm tauri ios init
pnpm tauri ios build --no-sign
```

需要 Xcode（当前 Tauri 模板需要较新的 Xcode）、CocoaPods、XcodeGen，以及 Rust 的 `aarch64-apple-ios` target。未签名 IPA 可通过 Sideloadly、AltStore 等工具用个人 Apple ID 重签后安装；这一步无法在没有 Apple 签名材料的 CI 中自动完成。

仅调试前端：

```bash
pnpm dev
```

类型检查与前端构建：

```bash
pnpm check
pnpm build
```

## 打包

Windows：

```bash
pnpm tauri build --bundles nsis
```

macOS（在对应架构的机器上生成 DMG）：

```bash
pnpm tauri build --target universal-apple-darwin --bundles dmg
```

Android：

```bash
pnpm android:build
```

Android APK 输出到：

```text
src-tauri/gen/android/app/build/outputs/apk/universal/release/
```

iOS 未签名 IPA：

```bash
pnpm tauri ios build --no-sign
```

输出在 `src-tauri/gen/apple/build/` 下。

GitHub Release：[拾字 GlyphTrace 1.1.0](https://github.com/pdcxs/GlyphTrace/releases/latest)

- `GlyphTrace-1.1.0-android-universal-debug-signed.apk` — Android 通用 APK（调试签名）
- `GlyphTrace-1.1.0-windows-x64-setup.exe` — Windows 安装包
- `GlyphTrace-1.1.0-windows-x64-portable.exe` — Windows 免安装版
- `GlyphTrace-1.1.0-macos-universal.dmg` — macOS 通用安装包
- `GlyphTrace-1.1.0-ios-unsigned.ipa` — iPhone / iPad 未签名 IPA
- `SHA256SUMS.txt` — 校验文件

安装包未做商业代码签名，Windows SmartScreen 或 macOS Gatekeeper 可能提示未知开发者。iOS IPA 需要自行重签后安装。

## Android 签名

未提供签名配置时，Android release 构建会退回使用 Android 调试密钥，生成的文件名会带 `-debug-signed`。它可以直接安装测试，但**不适合上架 Google Play，也不能保证后续版本可覆盖安装**。

正式发布请生成自己的 upload keystore：

```powershell
keytool -genkeypair -v -keystore "$env:USERPROFILE\glyphtrace-upload.jks" `
  -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

本地签名时，创建 `src-tauri/gen/android/keystore.properties`（已被 `.gitignore` 忽略）：

```properties
storeFile=C:\\Users\\you\\glyphtrace-upload.jks
keyAlias=upload
storePassword=你的密码
keyPassword=你的密码
```

CI 中不需要提交这个文件，工作流会从 GitHub Secrets 生成。

## GitHub Actions 自动发布

工作流文件：[`.github/workflows/release.yml`](.github/workflows/release.yml)

### 首次上传

```bash
git init
git add .
git commit -m "feat: GlyphTrace"
git branch -M main
git remote add origin https://github.com/<你>/<仓库>.git
git push -u origin main
```

推送后，Actions 页面会出现 **Release** 工作流。Android 签名 secrets 是可选的；不配置也能生成调试签名 APK。

### 触发方式

1. **推送版本标签**：修改 `src-tauri/tauri.conf.json` 和 `package.json` 的版本号后，提交并打标签：

   ```bash
   git tag v1.1.0
   git push origin v1.1.0
   ```

   标签版本必须与 `src-tauri/tauri.conf.json` 的 `version` 一致。

2. **手动运行**：在 GitHub Actions 页面选择 **Release** → **Run workflow**。工作流会用当前 `tauri.conf.json` 的版本创建或更新 `v版本号` 的 Release。

只推送 `main` 分支不会发布 Release；需要推版本标签或在 Actions 页面手动运行。

一次运行会并行构建：

| Job | 产物 |
| --- | --- |
| Android APK | `GlyphTrace-<version>-android-universal.apk`（使用签名 secrets 时） |
| Windows | `GlyphTrace-<version>-windows-x64-setup.exe` 和便携版 |
| macOS | `GlyphTrace-<version>-macos-universal.dmg`（Intel + Apple Silicon） |
| iOS | `GlyphTrace-<version>-ios-unsigned.ipa`（未签名，需自行重签） |

全部任务完成后，自动创建/更新 GitHub Release，附带 `SHA256SUMS.txt`。发布成功后会清理旧的 `v1.0.0` Release。

> 如果发布步骤提示 `Resource not accessible by integration`，请到仓库的 **Settings → Actions → General → Workflow permissions**，允许工作流读写仓库内容。

### Android 签名 Secrets

在 **Settings → Secrets and variables → Actions** 添加：

| Secret | 内容 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | upload keystore 的 Base64 |
| `ANDROID_KEY_ALIAS` | 例如 `upload` |
| `ANDROID_KEY_PASSWORD` | key 密码 |
| `ANDROID_STORE_PASSWORD` | keystore 密码 |

导出 Base64：

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\glyphtrace-upload.jks")) | Set-Clipboard
```

```bash
# macOS / Linux
base64 -w0 ~/glyphtrace-upload.jks
```

如果未设置这 4 个 secrets，工作流仍会产出可安装的调试签名 APK；若只设置了一部分，工作流会报错，避免生成来源不明的签名包。

### 未签名说明

- Windows 安装包未做 Authenticode 签名，SmartScreen 会提示“未知发布者”。
- macOS DMG 未做 Apple 开发者签名和公证。若系统阻止打开，请右键应用选择“打开”，或执行：

  ```bash
  xattr -dr com.apple.quarantine /Applications/GlyphTrace.app
  ```

- iPhone / iPad 的 IPA 未使用 Apple 开发者证书签名，不能直接安装。可使用 Sideloadly、AltStore 等工具，以个人 Apple ID 重签后侧载；若希望 CI 直接产出可安装包，需要配置 Apple 签名证书与描述文件。

## 目录

```text
.github/workflows/release.yml  四平台构建与 GitHub Release
src/
  data/dictionary.ts           内置词库（200 个词，含拼音、释义、例句）
  lib/customWords.ts           自定义词条校验、CSV/TSV/JSON 解析
  lib/srs.ts                   间隔重复与记忆阶段
  lib/daily.ts                 自动选词、每日计划
  lib/storage.ts               本地持久化与数据校验
  components/                  手写板、复习弹窗、词库管理与生词详情
  pages/                       今日习字、生词本、记忆曲线
src-tauri/                     Tauri 2 配置与 Rust 入口
src-tauri/gen/android/         Android Studio 工程
examples/                       自定义词库导入示例
release/                        本地保存的发布产物（gitignored）
assets/                         应用图标源文件
```

## 复习阶梯

| 阶段 | 间隔 |
| --- | --- |
| 初识 | 10 分钟 |
| 第 1 次 | 1 小时 |
| 第 2 次 | 12 小时 |
| 第 3 次 | 1 天 |
| 第 4 次 | 2 天 |
| 第 5 次 | 4 天 |
| 第 6 次 | 7 天 |
| 第 7 次 | 15 天 |
| 第 8 次 | 30 天 |
| 第 9 次 | 60 天 |

“记住了”前进一格，“有点模糊”后退一格，“忘记了”回到十分钟后。完成 8 个阶段后记为“已掌握”。

## 图标

图标源文件为 `assets/glyphtrace-icon.png`，由 `scripts/make_icon.py` 生成，再用 `pnpm tauri icon` 导出各平台尺寸。
