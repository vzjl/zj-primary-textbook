// 单文件沿用 hash 路由，HTTP 页面沿用查询参数与当前站点路径。
const portable = import.meta.env.MODE === 'portable'
export const homeUrl = portable ? '#home' : './'
export const courseQuery = () => portable ? location.hash.slice(1) : location.search
export const courseUrl = (id: string, part?: string) =>
  (portable ? '#' : './') + '?unit=' + id + (part ? '&part=' + part : '')

export function rememberCourseUrl(url: string) {
  if (portable) {
    if (location.hash !== url) location.replace(url)
  } else if (location.search !== url.slice(2)) history.replaceState(null, '', url)
}
