import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import swup from '@swup/astro'
import robotsTxt from 'astro-robots-txt'
import { defineConfig } from 'astro/config'
import rehypeKatex from 'rehype-katex'
import remarkMath from 'remark-math'
import UnoCSS from 'unocss/astro'
import devtoolsJson from 'vite-plugin-devtools-json'
import { rehypeTableWrap } from './src/plugins/rehype-table-wrap'
import { remarkCjkIndent } from './src/plugins/remark-cjk-indent'
import { remarkStripToc } from './src/plugins/remark-strip-toc'

// https://astro.build/config
export default defineConfig({
  site: 'https://blog.roycejen.ren',
  prefetch: true,
  base: '/',
  vite: {
    plugins: [
      // eslint-disable-next-line ts/ban-ts-comment
      // @ts-ignore
      devtoolsJson(),
    ],
  },
  markdown: {
    remarkPlugins: [
      remarkStripToc,
      remarkCjkIndent,
      remarkMath,
    ],
    rehypePlugins: [
      rehypeTableWrap,
      rehypeKatex,
    ],
    shikiConfig: {
      // 颜色在 global.css 里定义，跟正文同一套墨水色
      theme: 'css-variables',
      wrap: true,
    },
  },
  integrations: [
    UnoCSS({ injectReset: true }),
    mdx({}),
    robotsTxt(),
    sitemap(),
    swup({
      theme: false,
      animationClass: 'transition-swup-',
      cache: true,
      preload: true,
      accessibility: true,
      smoothScrolling: true,
      updateHead: true,
      updateBodyClass: true,
    }),
  ],
})
