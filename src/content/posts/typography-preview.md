---
title: 排版预览
pubDate: 2026-12-03
categories: ['预览']
draft: true
description: '本地查看段首缩进、引用、代码块和表格'
slug: typography-preview
---

[TOC]

这一段顶格写，不应该有段首缩进。它用来和下面缩进过的段落对比。

​	这一段按 Typora 的写法，段首有零宽字符和 Tab，应该缩进两个字。后面的句子仍属于同一段，只有第一行缩进。

　　这一段用两个全角空格起头，也应该缩进两个字。

	如果这一行只用 Tab 顶格写中文，它应该仍是段落，并且缩进，而不是变成代码块。

## 引用

下面先放一段普通正文：引用块应该比这段更明显，左边有色条，背后有一层浅底。

> 这是一段没有段首缩进的引用。它应当整段贴着引用块的内边距，不要再额外缩进两个字。

> ​	这一段引用在稿子里缩进过，所以引用块内部的第一行再缩进两个字。
>
> 同一条引用里的第二段顶格写，不再缩进。这里还有 `行内代码` 和 **加粗文字**。

> 模型是对目标系统结构与运行逻辑的抽象，与原型相似但经过简化。只有通过校核和验证的模型，试验结论才有参考价值。

## 代码

行内代码 `text-indent`、`remarkCjkIndent` 应该有底色，和正文分开。围栏代码块用更鲜明的颜色，左上角标出语言，右上角可以复制。

一段说明放在代码前面。下面先是很短的 TypeScript。

```ts
export function hello(name: string) {
  const message = `你好，${name}`
  return message
}
```

仿真里更常见的是按时间步推进。这个例子长一些，用来看换行、注释和类型。

```ts
interface StepResult {
  time: number
  position: number
  velocity: number
}

/** 用固定步长推进一个一维质点，遇到边界就反向 */
export function step(time: number, position: number, velocity: number, dt = 0.05): StepResult {
  const next = position + velocity * dt
  if (next < 0 || next > 100)
    return { time: time + dt, position: Math.min(100, Math.max(0, next)), velocity: -velocity }

  return { time: time + dt, position: next, velocity }
}
```

```python
def simulate(steps: int) -> float:
    """离散事件的一个最小循环：只在事件发生时推进时钟。"""
    clock = 0.0
    total = 0.0
    for index in range(steps):
        clock += 0.5
        total += index * clock
    return total
```

```cpp
struct Engagement {
  double simTime;
  int shooterId;
  int targetId;
};

Engagement fire(double simTime, int shooterId, int targetId) {
  return Engagement{simTime, shooterId, targetId};
}
```

```bash
corepack pnpm dev --host 127.0.0.1
curl http://127.0.0.1:4321/posts/typography-preview/
```

```json
{
  "scenario": "超视距空战",
  "steps": 240,
  "agents": ["fighter", "missile", "awacs"]
}
```

```
没有语言标记的代码块不显示语言名。
    这一行前面的空格要保留。
```

## 表格

| 等级 | 能力说明 | 是否需要人工 |
| :--: | --- | :---: |
| 1 | 无计算机辅助，全流程人工操作 | 是 |
| 2 | 计算机给出全部可选行动方案 | 部分 |
| 3 | 系统自动执行，事后必须向人汇报 | 否 |

| 维度 | 传统仿真 | 基于智能体 |
| --- | --- | --- |
| 建模视角 | 自顶向下，直接建立整个系统的方程或流程 | 自底向上，先建每个个体，再让它们互动 |
| 实体处理 | 系统级变量、平均值、聚合实体 | 每个平台都是独立个体，可以单独追踪 |
| 复杂度来源 | 预先写好的全局规则 | 个体局部决策加上交互之后涌现出来 |
| 适用场景 | 流程明确、适合做宏观聚合的系统 | 个体差异大、会出现涌现现象的系统 |

## 动态图

Markdown 里直接插 GIF，应当保持动画，不要被压成一张静图。

![一段从左往右走的示意](./picture/motion-demo.gif)

