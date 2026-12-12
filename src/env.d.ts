/// <reference types="vite/client" />

/** content.json：类型来自 src/types.ts（避免对大 JSON 做逐字面量推断） */
declare module '@/generated/content.json' {
  import type { ContentData } from '@/types'
  const data: ContentData
  export default data
}
