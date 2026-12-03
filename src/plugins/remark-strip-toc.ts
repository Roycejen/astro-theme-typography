interface MdNode {
  type: string
  value?: string
  children?: MdNode[]
}

/** Typora 用单独一行 [TOC] 表示这篇文章需要目录 */
const TOC_LINE = /^\[toc\]$/i

export function markdownHasToc(source: string) {
  return source.split(/\r?\n/).some(line => TOC_LINE.test(line.trim()))
}

function plain(node: MdNode): string {
  if (node.value && !node.children?.length)
    return node.value
  return (node.children ?? []).map(plain).join('')
}

export function remarkStripToc() {
  const transform = (tree: MdNode) => {
    if (!tree.children)
      return
    tree.children = tree.children.filter((node) => {
      if (node.type !== 'paragraph')
        return true
      const text = plain(node).trim()
      return !(TOC_LINE.test(text) || /^toc$/i.test(text))
    })
  }
  // 断言只为了对上 Astro 的插件类型，运行时仍会收到语法树
  return transform as () => undefined
}
