interface Point {
  line: number
  column: number
  offset?: number
}

interface Position {
  start: Point
  end: Point
}

interface MdNode {
  type: string
  value?: string
  lang?: string | null
  url?: string
  alt?: string
  children?: MdNode[]
  position?: Position
  data?: Record<string, unknown>
}

/** Typora 段首会插入零宽字符，后面再跟 Tab 或空格 */
const ZERO_WIDTH = new Set(['\u200B', '\u200C', '\u200D', '\uFEFF'])
const INDENT_SPACE = new Set([' ', '\t', '\u00A0', '\u3000'])

function stripTyporaIndent(value: string): string {
  let index = 0
  while (index < value.length && ZERO_WIDTH.has(value[index]!))
    index += 1
  if (index > 0) {
    while (index < value.length && INDENT_SPACE.has(value[index]!))
      index += 1
    return value.slice(index)
  }

  while (index < value.length && (value[index] === '\u3000' || value[index] === '\u00A0'))
    index += 1
  return index > 0 ? value.slice(index) : value
}
const FENCE_RE = /^\s{0,3}(```|~~~)/
/** 明显的代码片段，避免把真正的缩进代码块改回段落 */
const CODE_HINT = /(?:function|const|let|var|import|export|class)\b|=>|<\/?[a-zA-Z]|^\s*[{};]/m

/**
 * 去掉 Typora 写在段首的零宽字符和 Tab。
 * 这些字符在 CommonMark 里要么被折叠掉，要么整行变成代码块。
 */
export function normalizeMarkdownIndent(source: string): string {
  const lines = source.split(/\r?\n/)
  let fence: string | null = null

  return lines.map((line) => {
    const fenceMatch = line.match(FENCE_RE)
    if (fenceMatch) {
      const marker = fenceMatch[1]
      if (!fence)
        fence = marker
      else if (line.trimStart().startsWith(marker))
        fence = null
      return line
    }
    if (fence)
      return line
    return normalizeLine(line)
  }).join('\n')
}

function normalizeLine(line: string): string {
  const quote = line.match(/^(?:>\s*)*/)?.[0] ?? ''
  let rest = line.slice(quote.length)
  rest = stripTyporaIndent(rest)

  if (/^(?:\t| {4,})/.test(rest)) {
    const body = rest.replace(/^[ \t]+/, '')
    if (isProseText(body))
      rest = body
  }

  return quote + rest
}

function isProseText(value: string): boolean {
  const text = value.trim()
  if (!text || !/\p{Script=Han}/u.test(text))
    return false
  if (/^(?:[-*+]|\d+[.)])\s/.test(text) || /^#{1,6}\s/.test(text) || text.startsWith('|'))
    return false
  if (text.includes('```') || text.includes('~~~'))
    return false
  return !CODE_HINT.test(text)
}

function sliceByPosition(source: string, node: MdNode): string | null {
  const start = node.position?.start
  const end = node.position?.end
  if (!start || !end)
    return null
  if (start.offset != null && end.offset != null)
    return source.slice(start.offset, end.offset)

  const lines = source.split(/\r?\n/)
  if (start.line === end.line)
    return (lines[start.line - 1] ?? '').slice(start.column - 1, end.column - 1)

  const first = (lines[start.line - 1] ?? '').slice(start.column - 1)
  const middle = lines.slice(start.line, end.line - 1)
  const last = (lines[end.line - 1] ?? '').slice(0, Math.max(0, end.column - 1))
  return [first, ...middle, last].join('\n')
}

/**
 * CommonMark 会把「**汉字**汉字」错配成中间那一小段加粗。
 * 段落里还留着字面量 ** 时，按源码重新配对。
 */
function repairBrokenStrong(node: MdNode, source: string) {
  const broken = node.children?.some(child => child.type === 'text' && child.value?.includes('**'))
  if (!broken)
    return
  const raw = sliceByPosition(source, node)
  if (raw == null || raw.includes('$'))
    return
  let text = raw
  if (node.type === 'heading')
    text = text.replace(/^#{1,6}[ \t]+/, '')
  text = stripTyporaIndent(text).replace(/\n+/g, ' ')
  node.children = parseInlines(text)
}

function lineHasIndent(body: string): boolean {
  if (!body)
    return false
  const first = body[0]!
  if (ZERO_WIDTH.has(first) || first === '\u3000' || first === '\u00A0' || first === '\t')
    return true
  return body.startsWith('  ')
}

/** 只认稿子里真实写出的段首缩进，列表的结构空格不算 */
function paragraphWasIndented(node: MdNode, source: string, inList: boolean): boolean {
  const first = node.children?.[0]
  if (first?.type === 'text' && first.value != null && stripTyporaIndent(first.value) !== first.value)
    return true
  if (inList)
    return false
  const lineNo = node.position?.start.line
  if (!lineNo)
    return false
  const raw = source.split(/\r?\n/)[lineNo - 1] ?? ''
  const body = raw.replace(/^(?:>[ \t]*)+/, '')
  return lineHasIndent(body)
}

function markIndent(node: MdNode) {
  const data: Record<string, unknown> = { ...node.data }
  const hProperties = { ...(data.hProperties as Record<string, unknown> | undefined) }
  const className = Array.isArray(hProperties.className) ? [...hProperties.className] : []
  if (!className.includes('typo-indent'))
    className.push('typo-indent')
  hProperties.className = className
  data.hProperties = hProperties
  node.data = data
}

function stripParagraphIndent(node: MdNode) {
  const first = node.children?.[0]
  if (first?.type !== 'text' || first.value == null)
    return
  const next = stripTyporaIndent(first.value)
  if (next === first.value)
    return
  if (next.length === 0)
    node.children?.shift()
  else
    first.value = next
}

function isIndentedProseCode(node: MdNode, source: string): boolean {
  if (node.lang)
    return false
  const lineNo = node.position?.start.line
  if (!lineNo)
    return false
  const raw = source.split(/\r?\n/)[lineNo - 1] ?? ''
  if (FENCE_RE.test(raw) || !/^[\t ]/.test(raw))
    return false
  return isProseText(node.value ?? '')
}

function parseInlines(input: string): MdNode[] {
  const nodes: MdNode[] = []
  const re = /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|(?<!\*)\*([^*]+)\*(?!\*)/gu
  let last = 0

  for (const match of input.matchAll(re)) {
    const index = match.index ?? 0
    if (index > last)
      nodes.push({ type: 'text', value: input.slice(last, index) })

    if (match[1] != null && match[2] != null) {
      nodes.push({ type: 'image', url: match[2], alt: match[1] })
    }
    else if (match[3] != null && match[4] != null) {
      nodes.push({
        type: 'link',
        url: match[4],
        children: [{ type: 'text', value: match[3] }],
      })
    }
    else if (match[5] != null) {
      nodes.push({ type: 'inlineCode', value: match[5] })
    }
    else if (match[6] != null) {
      nodes.push({
        type: 'strong',
        children: [{ type: 'text', value: match[6] }],
      })
    }
    else if (match[7] != null) {
      nodes.push({
        type: 'emphasis',
        children: [{ type: 'text', value: match[7] }],
      })
    }
    last = index + match[0].length
  }

  if (last < input.length)
    nodes.push({ type: 'text', value: input.slice(last) })

  return nodes.filter(node => node.type !== 'text' || (node.value?.length ?? 0) > 0)
}

function codeToParagraphs(value: string): MdNode[] {
  return value.split(/\n\s*\n/).flatMap((block) => {
    const text = block.replace(/\n/g, ' ').trim()
    if (!text)
      return []
    const paragraph: MdNode = { type: 'paragraph', children: parseInlines(text) }
    markIndent(paragraph)
    stripParagraphIndent(paragraph)
    return [paragraph]
  })
}

function transformParent(node: MdNode, source: string, inList = false) {
  if (!node.children)
    return
  const next: MdNode[] = []

  for (const child of node.children) {
    if (child.type === 'code' && isIndentedProseCode(child, source)) {
      next.push(...codeToParagraphs(child.value ?? ''))
      continue
    }
    if (child.type === 'paragraph' || child.type === 'heading' || child.type === 'tableCell') {
      if (child.type === 'paragraph') {
        if (paragraphWasIndented(child, source, inList))
          markIndent(child)
        stripParagraphIndent(child)
      }
      repairBrokenStrong(child, source)
    }
    if (child.children)
      transformParent(child, source, inList || child.type === 'listItem')
    next.push(child)
  }

  node.children = next
}

/** 去掉会被 Markdown 吃掉的段首标记；只有原稿缩进过的段落才标 typo-indent */
export function remarkCjkIndent() {
  const transform = (tree: MdNode, file: { toString: () => string }) => {
    transformParent(tree, file.toString())
  }
  // 断言只为了对上 Astro 的插件类型，运行时仍会收到语法树和源码
  return transform as () => undefined
}
