import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkMath from 'remark-math'
import remarkGfm from 'remark-gfm'
import remarkDirective from 'remark-directive'
import remarkContainer from './remark-container.mjs'
import remarkCodeMeta from './remark-code-meta.mjs'
import remarkBilibili from './remark-bilibili.mjs'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeFootnote from './rehype-footnote.mjs'
import rehypeKatex from 'rehype-katex'
import rehypePrism from 'rehype-prism-plus'
import rehypeCodeBlock from './rehype-code-block.mjs'
import rehypeDetailsSummary from './rehype-details-summary.mjs'
import rehypeHeading from './rehype-heading.mjs'
import rehypeStringify from 'rehype-stringify'

const processor = unified()
  .use(remarkParse)
  .use(remarkMath)
  .use(remarkGfm)
  .use(remarkDirective)
  .use(remarkContainer)
  .use(remarkCodeMeta)
  .use(remarkBilibili)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeFootnote)
  .use(rehypeKatex)
  .use(rehypePrism, { ignoreMissing: true })
  .use(rehypeCodeBlock)
  .use(rehypeDetailsSummary)
  .use(rehypeHeading)
  .use(rehypeStringify)

/** 渲染 Markdown 为 HTML，并返回 rehype-heading 收集的标题（目录 / 锚点） */
export async function renderMarkdown(markdown) {
  const result = await processor.process(markdown)
  return {
    html: String(result),
    headings: result.data.headings || [],
  }
}
