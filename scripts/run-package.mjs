import { spawnSync } from 'node:child_process'

const child = spawnSync(process.env.PYTHON || 'python', ['scripts/package.py'], {stdio:'inherit'})
if (child.error) throw child.error
process.exitCode = child.status ?? 1
