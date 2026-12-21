#!/usr/bin/env node
/**
 * 拾阶创作套件 · 环境自检脚本（Node / 依赖 / 浏览器验收 / Python+SymPy / Android APK 环境）
 * 用法：node scripts/check-env.mjs [--root <项目目录>]
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const args = process.argv.slice(2)
const rootIdx = args.indexOf('--root')
const root = path.resolve(rootIdx >= 0 && args[rootIdx + 1] ? args[rootIdx + 1] : process.cwd())

function run(cmd, cmdArgs) {
  try {
    const r = spawnSync(cmd, cmdArgs, { encoding: 'utf8', shell: cmd === 'npm' && process.platform === 'win32', timeout: 8000 })
    if (r.error || r.status !== 0) return { ok: false, out: (r.stdout || r.stderr || '').trim() }
    return { ok: true, out: (r.stdout || r.stderr || '').trim().split(/\r?\n/)[0] || '' }
  } catch (e) {
    return { ok: false, out: String(e) }
  }
}

function findAndroidSdk() {
  const candidates = [
    path.join(root, 'android-sdk'),
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : '',
  ].filter(Boolean)
  for (const dir of candidates) {
    const btDir = path.join(dir, 'build-tools')
    const platDir = path.join(dir, 'platforms')
    if (fs.existsSync(btDir) && fs.existsSync(platDir)) {
      const btVersions = fs.readdirSync(btDir).filter(x=>/^\d+\.\d+\.\d+$/.test(x)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
      const platforms = fs.readdirSync(platDir).filter(x=>/^android-\d+$/.test(x)&&Number(x.slice(8))>=34&&fs.existsSync(path.join(platDir,x,'android.jar'))).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
      for (const version of btVersions) {
        const bt = path.join(btDir, version)
        const hasAapt2 = fs.existsSync(path.join(bt, process.platform === 'win32' ? 'aapt2.exe' : 'aapt2'))
        const hasD8 = fs.existsSync(path.join(bt, process.platform === 'win32' ? 'd8.bat' : 'd8'))
        const hasSigner = fs.existsSync(path.join(bt, process.platform === 'win32' ? 'apksigner.bat' : 'apksigner'))
        const hasAlign = fs.existsSync(path.join(bt,process.platform === 'win32' ? 'zipalign.exe' : 'zipalign'))
        if (platforms.length && hasAlign && hasAapt2 && hasD8 && hasSigner) {
          return { ok: true, sdk: dir, buildTools: version, platform: platforms[0] }
        }
      }
    }
  }
  return { ok: false }
}

const [major, minor] = process.versions.node.split('.').map(Number)
const nodeOk = major > 26 || (major === 26 && minor >= 13)
const npmRes = run('npm', ['--version'])
const hasNodeModules = fs.existsSync(path.join(root, 'node_modules', 'vite'))
const hasPlaywright = fs.existsSync(path.join(root, 'node_modules', 'playwright')) || fs.existsSync(path.join(root, 'node_modules', '@playwright', 'test'))

let pythonCmd = null
let sympyOk = false
for (const candidate of ['python', 'python3', 'py']) {
  const r = run(candidate, ['--version'])
  if (r.ok && /Python\s+3\./i.test(r.out)) {
    pythonCmd = `${candidate} (${r.out})`
    const sym = run(candidate, ['-c', 'import sympy; print(sympy.__version__)'])
    if (sym.ok) sympyOk = true
    break
  }
}

const javacRes = run('javac', ['-version'])
const jdkReady = javacRes.ok && Number(javacRes.out.match(/\d+/)?.[0])>=17
const sdkRes = findAndroidSdk()
const apkReady = jdkReady && sdkRes.ok && process.platform === "win32"

const rows = [
  ['Node.js (>=26.13.0，构建 HTML 必需)', nodeOk ? '✅ 就绪' : '❌ 版本过低', `v${process.versions.node}`],
  ['npm 包管理器', npmRes.ok ? '✅ 就绪' : '❌ 未找到', npmRes.ok ? `v${npmRes.out}` : '请安装 Node.js 26.13.0+'],
  ['项目依赖 (node_modules)', hasNodeModules ? '✅ 已安装' : '⚠️ 未安装', hasNodeModules ? '可直接构建 HTML' : '请先在项目目录执行 npm install'],
  ['无头浏览器测试 (Playwright)', hasPlaywright ? '✅ 已安装' : '⚠️ 未安装', hasPlaywright ? '可运行自动化页面冒烟测试' : 'npm install 后可用，或手工用浏览器打开验货'],
  ['Python 3 + SymPy (数理验算可选)', sympyOk ? '✅ 完整就绪' : pythonCmd ? '⚠️ 有 Python 无 SymPy' : 'ℹ️ 未安装（文科可跳过）', sympyOk ? pythonCmd : pythonCmd ? `${pythonCmd}，理科可装 pip install sympy` : '文科制作无需安装'],
  ['Android APK 打包环境 (JDK + SDK)', apkReady ? '✅ 完整就绪' : '⚠️ 未配置（仅影响 APK）', apkReady ? `JDK + SDK ${sdkRes.platform} / build-tools ${sdkRes.buildTools}` : `JDK:${jdkReady ? '有' : '缺'}，Android SDK:${sdkRes.ok ? '有' : '缺'}（仍可正常生成离线 HTML）`],
]

console.log('=== 拾阶创作套件 · 环境自检报告 ===')
console.log(`项目目录：${root}`)
console.log('')
for (const [name, status, detail] of rows) {
  console.log(`- ${name}：${status}  (${detail})`)
}
console.log('')
console.log('结论：')
if (nodeOk && hasNodeModules) {
  console.log('  • 离线单文件 HTML 构建环境：✅ 已就绪，可直接开始制作并生成单文件学习网页。')
} else if (nodeOk) {
  console.log('  • 离线单文件 HTML 构建环境：⚠️ 需先运行一次 `npm install` 安装依赖后再构建。')
} else {
  console.log('  • 离线单文件 HTML 构建环境：❌ 请先安装 Node.js 26.13.0 或更高版本。')
}
if (apkReady) {
  console.log('  • 安卓 APK 打包环境：✅ 编译工具已就绪。正式签名还需要已有密钥和 SHIJIE_KEYSTORE_PASS 环境变量。')
} else {
  console.log('  • 安卓 APK 打包环境：⚠️ 当前电脑暂未配齐 JDK/Android SDK，建议先产出离线单文件 HTML（手机浏览器直接打开或部署 GitHub Pages）；如需打包 APK，再按 android-app/APK更新与打包说明.md 补装环境。')
}

process.exit(nodeOk ? 0 : 1)
