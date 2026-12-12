/* 站点已不再注册 Service Worker。
 * 仍装着旧版本的浏览器在下一次导航做脚本更新时会取到这份文件：
 * 清空本域全部缓存、注销自身，让页面回到只依赖网络的状态。 */
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
      await self.registration.unregister()
      const clients = await self.clients.matchAll({ type: 'window' })
      await Promise.all(
        clients.map((client) => client.navigate(client.url).catch(() => {}))
      )
    })()
  )
})
