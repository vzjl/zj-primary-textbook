import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)

// 仅网页版（PWA）启用离线缓存状态条；单文件离线 HTML 不需要 Service Worker。
if (__PWA__) {
  void import('./pwaStatus')
}
