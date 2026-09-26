---
title: 让你的洛谷主页拥有新前端风格！
date: 2026-09-24
cover: https://cdn.luogu.com.cn/upload/image_hosting/v12ythfc.webp
links:
  - label: 在洛谷保存站查看
    url: https://www.luogu.me/article/tssdhtg6
description: 新前端主页？
tags: [洛谷, 脚本]
published: true
---

:::warning[声明]{open}
本脚本**完全只修改了前端**，**不会发起任何 API 请求**，绝不会对洛谷服务器造成压力，希望审核通过。
:::

# 前言

众所周知，洛谷最近进行了一系列大更新，于是洛谷前端便分为了新前端和旧前端，新特性如卡片模糊等只在新前端上有，而主页作为一个常用页面却[迟迟不更新](https://www.luogu.com.cn/ticket/EVWJ935595)，在新版主题编辑器出来后，主页和其他页面的差异便更加明显，于是我想到了写一个脚本把主页改造为新前端样式。脚本使用了 DeepSeek 辅助编写。

# 截图

## 原版

![原版](https://cdn.luogu.com.cn/upload/image_hosting/me2lvi6g.webp)

## 安装后

![安装后](https://cdn.luogu.com.cn/upload/image_hosting/v12ythfc.webp)

# 特性

- 完全兼容现有洛谷的主题编辑器
- 一部分控件样式修改为了和新前端一致

# 安装

先安装 [Tampermonkey](https://www.tampermonkey.net/) 然后点击添加新脚本，复制进去并保存，然后刷新首页即可。

:::info[脚本]
```javascript
// ==UserScript==
// @name         洛谷首页 · 新版前端视觉
// @namespace    https://github.com/SomeoneHX
// @version      2.3.1
// @description  把首页内容区改造为 columba 新版前端的视觉：主题背景层、毛玻璃卡片、新版排版与控件。跟随站点的自定义主题
// @author       SomeoneHX
// @match        https://www.luogu.com.cn/
// @match        https://www.luogu.com.cn/index
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict'

  /* ---------- 固定值：与主题无关的视觉常量，取自新版页面的 computed style ---------- */

  const FIXED = {
    cardRadius: '4px',
    cardPadding: '20.8px',
    cardShadow: '0 1px 3px rgba(26, 26, 26, .1)',
    contentMax: '1200px',
    contentPad: '16px',
    contentPadTop: '24px',
    title: '#262626',
    text: '#404040',
    primary: '#3498db',
    error: '#e74c3c',
    border: '#e8e8e8',
    borderStrong: '#bfbfbf',
    fieldBack: '#ffffff',
    radiusSmall: '3px',
    topBarHeight: '56px',
    midFade: '400px',   // 渐隐距离，站内为常量
  }

  /* ---------- 主题回退值：主题 JSON 是稀疏的，缺项按站点默认值补齐 ---------- */

  const FALLBACK = {
    back: '#efefef',
    fade: 0,
    blur: 0,
    midOpts: {},
  }

  /* 卡片毛玻璃：站点按 blur 取值分档 —— 1010 为轻量，其余非零值为标准。blur 为 0 时无毛玻璃。
     毛玻璃偏好为 disabled 时站点会摘掉 .theme-frosted，卡片回落实心 #fff（--theme-card-background
     算出的 rgba(255,255,255,.95) 会被 .l-card[data-v-*]{background-color:#fff} 覆盖） */
  function cardVars(blur) {
    if (!blur || localStorage.getItem('themeBlurPreference') === 'disabled') {
      return { back: '#ffffff', filter: 'none' }
    }
    return Number(blur) === 1010
      ? { back: 'rgba(255, 255, 255, .8)', filter: 'blur(2px)' }
      : { back: 'rgba(255, 255, 255, .75)', filter: 'blur(10px)' }
  }

  /* ---------- 读取站点主题 ---------- */

  function readTheme() {
    const el = document.getElementById('luogu-theme')
    if (!el) return null
    try {
      return JSON.parse(el.textContent)
    } catch (e) {
      return null
    }
  }

  /** 外壳用 --top-side-offset / --left-side-offset 表示顶栏与侧栏占位（侧栏收起时为 0） */
  function shellOffsets() {
    const shell = document.querySelector('.main-container')
    const cs = shell && getComputedStyle(shell)
    return {
      top: (cs && cs.getPropertyValue('--top-side-offset').trim()) || FIXED.topBarHeight,
      left: (cs && cs.getPropertyValue('--left-side-offset').trim()) || '0px',
    }
  }

  /** 中景选项 → 背景各层取值，与站点对 midOpts 的映射一致 */
  function midVars(mid) {
    const repeat = mid.repeat === 'all' ? 'repeat'
      : mid.repeat === 'x' ? 'repeat-x'
      : mid.repeat === 'y' ? 'repeat-y' : 'no-repeat'

    // cover / contain 透传，其余按空白切分后补 %（0 视为 auto），缺省 auto
    const size = mid.size
      ? (mid.size === 'cover' || mid.size === 'contain'
        ? mid.size
        : String(mid.size).trim().split(/\s+/).map(v => (v === '0' ? 'auto' : v + '%')).join(' '))
      : 'auto'

    const position = mid.position ? `${mid.position[0]}% ${mid.position[1]}%` : '0 0'

    // 中景颜色：单色取同色渐变，多色按 degree（缺省 0）取角度
    const colors = (mid.color || []).filter(Boolean)
    const color = colors.length
      ? (colors.length === 1
        ? `linear-gradient(${colors[0]}, ${colors[0]})`
        : `linear-gradient(${mid.degree === undefined ? 0 : mid.degree}deg, ${colors.join(', ')})`)
      : 'none'

    const brightness = Number(mid.brightness) || 0
    const filter = brightness === 0
      ? 'none'
      : `brightness(${Math.max(0, Math.min(200, brightness + 100))}%)`

    return { repeat, size, position, color, filter }
  }

  /** 把站点主题 + 固定值整理成 CSS 变量 */
  function resolveVars() {
    const theme = readTheme()
    const body = Object.assign({}, FALLBACK, (theme && theme.lBody) || {})
    const mid = Object.assign({}, FALLBACK.midOpts, body.midOpts || {})
    const midVar = midVars(mid)

    // fade: >0 从上淡出 / 0 全屏 / <0 从下淡出
    const fade = Number(body.fade)
    const fadeMode = !isFinite(fade) || fade > 0 ? 'top' : fade === 0 ? 'full' : 'bottom'

    // blur: 0 为关闭，1010 为轻量档，其余非零值为标准档
    const card = cardVars(body.blur)

    const v = {
      '--lgh-page-back': body.back || FALLBACK.back,
      '--lgh-mid-image': body.image ? `url("${body.image}")` : 'none',
      '--lgh-mid-color': midVar.color,
      '--lgh-mid-filter': midVar.filter,
      '--lgh-mid-size': midVar.size,
      '--lgh-mid-repeat': midVar.repeat,
      '--lgh-mid-pos': midVar.position,
      '--lgh-card-back': card.back,
      '--lgh-card-blur': card.filter,
      '--lgh-card-radius': FIXED.cardRadius,
      '--lgh-card-padding': FIXED.cardPadding,
      '--lgh-card-shadow': FIXED.cardShadow,
      '--lgh-title': FIXED.title,
      '--lgh-text': FIXED.text,
      '--lgh-primary': FIXED.primary,
      '--lgh-error': FIXED.error,
      '--lgh-border': FIXED.border,
      '--lgh-border-strong': FIXED.borderStrong,
      '--lgh-field-back': FIXED.fieldBack,
      '--lgh-radius-sm': FIXED.radiusSmall,
    }

    if (fadeMode === 'full') {
      const offset = shellOffsets()
      v['--lgh-mid-position'] = 'fixed'
      v['--lgh-mid-inset'] = `${offset.top} 0 0 ${offset.left}`
      v['--lgh-mid-height'] = 'auto'
      v['--lgh-mid-mask'] = 'none'
    } else if (fadeMode === 'bottom') {
      v['--lgh-mid-position'] = 'absolute'
      v['--lgh-mid-inset'] = 'auto 0 0 0'
      v['--lgh-mid-height'] = FIXED.midFade
      v['--lgh-mid-mask'] = `linear-gradient(to top, #000 0, transparent ${FIXED.midFade})`
    } else {
      v['--lgh-mid-position'] = 'absolute'
      v['--lgh-mid-inset'] = '0 0 auto 0'
      v['--lgh-mid-height'] = FIXED.midFade
      v['--lgh-mid-mask'] = `linear-gradient(to bottom, #000 0, transparent ${FIXED.midFade})`
    }
    // 全屏模式下页脚浮在背景图上，站点给它的模糊很轻（.theme-frosted.theme-mid-full > footer）
    const footerBlur = body.blur && body.blur !== 'disabled' && fadeMode === 'full' ? 'blur(2px)' : ''

    return { vars: v, footerBlur }
  }

  /* ---------- 样式 ---------- */

  const css = `
/* 站点外壳给 main 写了内联 background-color，需用 important 覆盖。
   .main-container 的 class 随侧栏状态动态绑定、自己加的类会被 Vue 重写，故用结构选择器；
   同时给 main 也加一条，避免个别环境不支持 :has() 时底色失效 */
.main-container:has(#app-old) {
  position: relative;
  background-color: var(--lgh-page-back, ${FALLBACK.back}) !important;
}
.lgh-page {
  background-color: var(--lgh-page-back, ${FALLBACK.back}) !important;
}
/* 背景层挂在 .main-container 上：页脚是 main 的兄弟节点，也要落在背景图里 */
.main-container:has(#app-old)::before {
  content: "";
  position: var(--lgh-mid-position, absolute);
  inset: var(--lgh-mid-inset, 0 0 auto 0);
  height: var(--lgh-mid-height, ${FIXED.midFade});
  /* 两层背景（图在上、中景色在下）与站点 .theme-page::before 一致 */
  background-image: var(--lgh-mid-image, none), var(--lgh-mid-color, none);
  background-size: var(--lgh-mid-size, auto), 100% 100%;
  background-repeat: var(--lgh-mid-repeat, no-repeat), no-repeat;
  background-position: var(--lgh-mid-pos, 0 0), center;
  filter: var(--lgh-mid-filter, none);
  -webkit-mask-image: var(--lgh-mid-mask, none);
  mask-image: var(--lgh-mid-mask, none);
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  pointer-events: none;
  z-index: 0;
}

/* 内容容器本身是 #app-old，站点用 ID 选择器设了 max-width:100% 与 margin-bottom，
   特异性高于类选择器，宽度限制需用 important 覆盖。
   这里直接用 #app-old 而不是脚本加的类：它是服务端直出的，解析期就存在，
   而轮播在初始化那一刻就把幻灯片尺寸缓存下来，晚于它应用就会留下错误的尺寸 */
#app-old {
  max-width: ${FIXED.contentMax} !important;
  min-width: 448px;
  margin-left: auto !important;
  margin-right: auto !important;
  padding: ${FIXED.contentPadTop} ${FIXED.contentPad} 0;
  box-sizing: border-box;
  color: var(--lgh-text, ${FIXED.text});
}
#app-old .lg-index-content.am-center {
  width: auto;
  max-width: none;
}
/* 旧版内容容器自带 margin-top:20px 与 16px 水平内边距，会与外层的新版
   padding-top:24px / padding:16px 叠加，卡片因此比新版窄 32px、偏右 32px */
#app-old .lg-index-content {
  margin-top: 0;
  padding-left: 0;
  padding-right: 0;
}

/* 栅格：AmazeUI 的列自带 0 10px 内边距，卡片会比新版窄 20px、偏右 10px。
   行取 -8px、列取 8px，等价于新版多栏的 16px 间距，卡片边缘与新版对齐 */
#app-old .am-g {
  width: calc(100% + 16px);
  margin-left: -8px;
  margin-right: -8px;
}
#app-old .am-g > [class*="am-u-"] {
  padding-left: 8px;
  padding-right: 8px;
}

/* 卡片：.lg-article → .l-card 视觉 */
#app-old .lg-article {
  position: relative;
  background-color: var(--lgh-card-back, rgba(255, 255, 255, .75));
  -webkit-backdrop-filter: var(--lgh-card-blur, blur(10px));
  backdrop-filter: var(--lgh-card-blur, blur(10px));
  border: 0;
  border-radius: var(--lgh-card-radius, ${FIXED.cardRadius});
  box-shadow: var(--lgh-card-shadow, ${FIXED.cardShadow});
  padding: var(--lgh-card-padding, ${FIXED.cardPadding});
  margin-bottom: var(--lgh-card-padding, ${FIXED.cardPadding});
  box-sizing: border-box;
  overflow: hidden;
}
#app-old .lg-article > h2 {
  color: var(--lgh-title, ${FIXED.title});
  font-size: 18px;
  font-weight: 700;
  line-height: 1.2;
  margin: 0 0 9px;
  padding: 0;
  border: 0;
}
#app-old .lg-article > h2::before,
#app-old .lg-article > h2::after {
  display: none;
}

/* .lg-small 保持原样：它是新版没有的紧凑信息区（10px/15px，内含浮动元素），
   改字号或行高会撑破条目高度 */

/* 链接不处理：外壳样式表里已有 a{transition:filter .1s} 与 a:hover{filter:brightness(.75)}，
   它同样作用于旧版内容区；在此重写只会覆盖掉带语义色的链接（如用户名） */

/* 条目：.am-panel 只改配色与边框，不动 padding / margin / display（原布局是固定高 + 浮动） */
#app-old .am-panel.lg-index-contest {
  background-color: var(--lgh-card-back, #fff);
  border-color: var(--lgh-border, ${FIXED.border});
  border-radius: var(--lgh-card-radius, ${FIXED.cardRadius});
  box-shadow: none;
}
#app-old .am-panel.lg-index-contest > header.am-panel-hd {
  background-color: transparent;
  border-bottom: 1px solid var(--lgh-border, ${FIXED.border});
}
#app-old .am-panel.lg-index-contest .am-panel-title {
  color: var(--lgh-title, ${FIXED.title});
}

/* 表单：输入框（amazeui 的 .am-input-group 规则特异性较高，这里同步提高） */
#app-old .am-input-group,
#app-old .am-input-group-btn {
  border-radius: var(--lgh-radius-sm, ${FIXED.radiusSmall});
}
#app-old input[type="text"],
#app-old .am-input-group > input.am-form-field,
#app-old .am-form-field {
  height: 31.75px;
  padding: 4.375px 7px;
  border: 1px solid var(--lgh-border-strong, ${FIXED.borderStrong});
  border-radius: var(--lgh-radius-sm, ${FIXED.radiusSmall});
  background-color: var(--lgh-field-back, #fff);
  font-size: 14px;
  line-height: 21px;
  color: var(--lgh-text, ${FIXED.text});
  box-shadow: none;
}
#app-old input[type="text"]::placeholder,
#app-old .am-form-field::placeholder {
  color: #757575;
}
#app-old input[type="text"]:focus,
#app-old .am-form-field:focus {
  border-color: var(--lgh-primary, ${FIXED.primary});
  box-shadow: 0 0 3px var(--lgh-primary, ${FIXED.primary});
  outline: none;
}

/* 表单：按钮。AmazeUI 各色板的边框色都等于自己的底色（看不见），新版按钮也是这个规则，
   所以这里只给边框宽度与样式，颜色由各色板决定；被改配色的几种在下面对应声明 */
#app-old .am-btn {
  height: 31.75px;
  padding: 4.375px 14px;
  border-width: 1px;
  border-style: solid;
  border-radius: var(--lgh-radius-sm, ${FIXED.radiusSmall});
  font-size: 14px;
  line-height: 21px;
  box-shadow: none;
  transition: none;
}

/* 焦点：旧版把 outline 写在普通 :focus 上，鼠标点击也会画框，而且它是全局规则 ——
   外壳渲染的侧栏、页脚也吃到了，所以这里不限定内容区。
   新版页面不加载 amazeui，按它的效果恢复成浏览器默认（鼠标点击不画框，键盘聚焦才有）；
   按钮则与新版一致，完全不画框 */
a:focus,
input[type="checkbox"]:focus,
input[type="radio"]:focus {
  outline: revert;
  outline-offset: revert;
}
.am-btn:focus,
.am-btn:active:focus {
  outline: none;
}
#app-old .am-btn-primary,
#app-old .am-btn-secondary {
  background-color: var(--lgh-primary, ${FIXED.primary});
  border-color: var(--lgh-primary, ${FIXED.primary});
  color: #fff;
}
#app-old .am-btn-primary:hover,
#app-old .am-btn-secondary:hover {
  background-color: rgba(52, 152, 219, .9);
  border-color: var(--lgh-primary, ${FIXED.primary});
  color: #fff;
}
#app-old .am-btn-default {
  background-color: transparent;
  border-color: var(--lgh-primary, ${FIXED.primary});
  color: var(--lgh-primary, ${FIXED.primary});
}
#app-old .am-btn-default:hover {
  background-color: rgba(52, 152, 219, .1);
  color: var(--lgh-primary, ${FIXED.primary});
}
#app-old .am-btn-danger {
  background-color: var(--lgh-error, ${FIXED.error});
  border-color: var(--lgh-error, ${FIXED.error});
  color: #fff;
}
#app-old .am-btn-danger:hover {
  background-color: rgba(231, 76, 60, .9);
}
/* 按下：新旧版都是实心按钮压暗一档，旧版的 inset 阴影由上面的 box-shadow 覆盖 */
#app-old .am-btn:not(:disabled):active {
  filter: brightness(.8);
}

/* 轮播 */
#app-old .am-slider,
#app-old .am-slider-slides,
#app-old .am-slider-slide,
#app-old .am-viewport,
#app-old .am-slides {
  border-radius: var(--lgh-card-radius, ${FIXED.cardRadius});
}
#app-old .am-slider-default .am-control-nav li a {
  border-radius: 50%;
}
`

  /* ---------- 注入与应用 ---------- */

  /** 样式表越早到场越好：轮播初始化时就把幻灯片尺寸算定，晚于它应用就留下过期尺寸。
      解析期 head 可能还不存在，此时返回 false，由调用方稍后重试 */
  function injectStyle() {
    if (document.getElementById('lgh-style')) return true
    const parent = document.head || document.documentElement
    if (!parent) return false
    const style = document.createElement('style')
    style.id = 'lgh-style'
    style.textContent = css
    parent.appendChild(style)
    return true
  }

  /** 解析期插入的样式表排在站点自己的样式表之前，同特异性的规则会被站点盖掉；
      DOM 就绪后把它移到 head 末尾 */
  function hoistStyle() {
    const style = document.getElementById('lgh-style')
    if (!style || !document.head) return
    if (style.parentNode !== document.head || document.head.lastElementChild !== style) {
      document.head.appendChild(style)
    }
  }

  /** 变量写在根元素上：背景层在 .main-container 上，卡片在内容容器内 */
  function applyThemeVars() {
    const { vars, footerBlur } = resolveVars()
    const root = document.documentElement.style
    for (const k in vars) root.setProperty(k, vars[k])
    const footer = document.querySelector('.main-container > footer')
    if (footer) footer.style.backdropFilter = footerBlur
  }

  function isHome() {
    const p = location.pathname
    return p === '/' || p === '/index'
  }

  /** 轮播把幻灯片的尺寸缓存在初始化那一刻，之后只在该插件自己的 resize 处理里重算。
     幻灯片宽度与视口不符、或位移不是幻灯片宽度的整数倍，都说明缓存已经过期 ——
     前者露出下一张的边，后者是整体错位；动画期间插件会忽略 resize，故重试 */
  function syncSlider(retries) {
    const slider = document.getElementById('lg-slider')
    const viewport = slider && slider.querySelector('.am-viewport')
    const container = slider && slider.querySelector('.am-slides')
    if (!viewport || !container) return
    const width = viewport.clientWidth
    let stale = false
    for (const slide of container.children) {
      const w = parseFloat(slide.style.width)
      if (w && Math.abs(w - width) >= 1) {
        stale = true
        break
      }
    }
    if (!stale) {
      const match = /translate3d\((-?[\d.]+)px/.exec(container.style.transform)
      const offset = match ? parseFloat(match[1]) : NaN
      if (isFinite(offset) && width && Math.abs(offset / width - Math.round(offset / width)) > 0.002) stale = true
    }
    if (!stale || retries <= 0) return
    window.dispatchEvent(new Event('resize'))
    setTimeout(() => syncSlider(retries - 1), 200)
  }

  /** 内容区被外壳移进 main 之后才能写变量：底色在 .main-container 上，卡片在内容区里 */
  function applySkin() {
    const main = document.querySelector('.main-container main')
    if (!main || !main.querySelector(':scope > div')) return false

    main.classList.add('lgh-page')
    applyThemeVars()
    return true
  }

  /** 主题切换时重新取一次变量 */
  function watchTheme() {
    const el = document.getElementById('luogu-theme')
    if (!el) return
    new MutationObserver(() => applyThemeVars()).observe(el, { childList: true, characterData: true, subtree: true })
  }

  /** 侧栏展开/收起时外壳的 class 与偏移变量都会变 */
  function watchShell() {
    const el = document.querySelector('.main-container')
    if (!el) return
    new MutationObserver(() => applyThemeVars()).observe(el, { attributes: true, attributeFilter: ['class'] })
  }

  /** 毛玻璃偏好由站点写在 localStorage 里，写入不会触发 #luogu-theme 的变化 */
  function watchStorage() {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      setItem.call(this, key, value)
      if (this === localStorage && key === 'themeBlurPreference') applyThemeVars()
    }
  }

  /** 皮肤应用后要挂的观察者与一次性同步 */
  function activate() {
    watchTheme()
    watchStorage()
    watchShell()
    syncSlider(10)
  }

  function start() {
    if (!isHome()) return

    // 样式先于一切注入：document-start 阶段 head 与 documentElement 都可能还没建立，用观察者等它出现
    if (!injectStyle()) {
      const observer = new MutationObserver(() => {
        if (injectStyle()) observer.disconnect()
      })
      observer.observe(document, { childList: true, subtree: true })
    }

    const run = () => {
      injectStyle()
      hoistStyle()
      if (applySkin()) {
        activate()
        return
      }
      let tries = 0
      const timer = setInterval(() => {
        tries += 1
        if (applySkin()) {
          activate()
          clearInterval(timer)
        } else if (tries > 40) {
          clearInterval(timer)
        }
      }, 250)
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true })
    } else {
      run()
    }
  }

  start()
})()

```
:::

# 注意事项

由于前端会变更，所以脚本可能会失效，本文章不会及时更新，如果有问题建议让AI改一改（）

# 和其他美化的区别

完全兼容洛谷自带的主题编辑器，而不只是覆盖样式，更好的融入新前端。