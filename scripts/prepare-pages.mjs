import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

export const demos = ['physics-newton2', 'history-shangyang']
export async function preparePages(outDir) {
  for (const name of demos) {
    const target = join(outDir, 'demos', name)
    await mkdir(target, { recursive: true })
    await copyFile(join('skills/shijie-content-studio/examples', name, 'demo-' + name + '.html'), join(target, 'index.html'))
  }
}
