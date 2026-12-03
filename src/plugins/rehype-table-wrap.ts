interface HastNode {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

/** 给表格加一层可横向滚动的容器，宽表不会把正文撑出页面 */
export function rehypeTableWrap() {
  return (tree: HastNode) => {
    wrap(tree)
  }
}

function wrap(node: HastNode) {
  if (!node.children)
    return

  for (let index = 0; index < node.children.length; index += 1) {
    const child = node.children[index]!
    if (child.type === 'element' && child.tagName === 'table') {
      node.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-wrap'] },
        children: [child],
      }
      continue
    }
    wrap(child)
  }
}
