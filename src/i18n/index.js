// 语言包按需加载：只有默认语言（英语）随主包打包，其余在启动时动态加载各自的 chunk。
// 全量静态引入时主包凭空多出 ~600K 源码（gz 后也有上百 K），而每个用户实际只用一份。
// 动态 chunk 未就绪前 t() 自动回退英文文案；首屏有 OROV 加载层遮着，绝大多数情况无感知。
import { reactive } from 'vue'
import enUS from './locales/en-US.js'

export const DEFAULT_LOCALE = 'en-US'
export const LOCALE_STORAGE_KEY = 'app_locale'

// 暂不对外提供的语言：只从选择列表里摘掉，语言包与加载器全部保留。
// 中文只在本地开发时可见（npm run dev），打包出来的线上产物一律不提供。
// 调试线上包时要临时看中文，把 HIDDEN_LOCALES 手动置空即可，其余代码不用动。
const IS_PROD = process.env.NODE_ENV === 'production'
const HIDDEN_LOCALES = IS_PROD ? ['zh-CN'] : []

function isHiddenLocale(locale) {
  return HIDDEN_LOCALES.indexOf(locale) > -1
}

export const localeOptions = [
  { code: 'zh-CN', label: '中文' },
  { code: 'en-US', label: 'English' },
  { code: 'ha-NG', label: 'Hausa' },
  { code: 'es-MX', label: 'Español' }
].filter((option) => !isHiddenLocale(option.code))

const localeLoaders = {
  'zh-CN': () => import('./locales/zh-CN.js'),
  'en-US': () => Promise.resolve({ default: enUS }),
  'ha-NG': () => import('./locales/ha-NG.js'),
  'es-MX': () => import('./locales/es-MX.js')
}

const messages = {
  'en-US': enUS
}

const loadingLocales = {}

// locale 本身和 revision 都必须是响应式的。
// 计算属性里的 $t() / getLocale() 读不到普通变量，Vue 会把旧译文缓存住；
// 语言包异步到达时 locale 字符串不变，只靠 revision 才能让这些计算属性再算一次。
const i18nState = reactive({
  locale: DEFAULT_LOCALE,
  revision: 0
})
const listeners = []

function touchLocale() {
  i18nState.revision += 1
}

function isKnownLocale(locale) {
  return !!localeLoaders[locale]
}

/**
 * 确保某语言包已就绪：未加载则动态拉取，就绪后通知监听者重渲染。
 * 加载失败只降级（该语言继续回退西语），不抛错——语言包挂了不该拖死启动。
 */
function ensureLocaleLoaded(locale) {
  if (messages[locale] || !localeLoaders[locale]) return Promise.resolve()
  if (!loadingLocales[locale]) {
    loadingLocales[locale] = localeLoaders[locale]()
      .then((mod) => {
        messages[locale] = (mod && mod.default) || mod
        touchLocale()
        listeners.forEach((listener) => listener(locale))
      })
      .catch((error) => {
        console.warn('load locale failed', locale, error)
        delete loadingLocales[locale]
      })
  }
  return loadingLocales[locale]
}

function applyHtmlLang(locale) {
  // #ifdef H5
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('lang', locale)
    }
  } catch (error) {}
  // #endif
}

function readStoredLocale() {
  try {
    const locale = uni.getStorageSync(LOCALE_STORAGE_KEY)
    // 被隐藏的语言即使存在本地也不生效，避免出现"选不到又回不去"的卡死状态
    if (isKnownLocale(locale) && !isHiddenLocale(locale)) {
      return locale
    }
  } catch (error) {}
  // 未手动选择过语言时，一律用默认语言（英语），不跟随浏览器语言
  return DEFAULT_LOCALE
}

function getValue(source, key) {
  return key.split('.').reduce((result, segment) => {
    if (!result || typeof result !== 'object') {
      return undefined
    }
    return result[segment]
  }, source)
}

function formatMessage(message, params) {
  if (!params || typeof message !== 'string') {
    return message
  }

  return message.replace(/\{(\w+)\}/g, (match, key) => {
    return params[key] === undefined ? match : params[key]
  })
}

export function initLocale() {
  i18nState.locale = readStoredLocale()
  applyHtmlLang(i18nState.locale)
  // 非默认语言在这里异步拉语言包；OROV 首屏加载层正好遮住这个窗口
  ensureLocaleLoaded(i18nState.locale)
  return i18nState.locale
}

export function getLocale() {
  void i18nState.revision
  return i18nState.locale
}

export function getLocaleOptions() {
  return localeOptions
}

export function setLocale(locale) {
  if (!isKnownLocale(locale) || isHiddenLocale(locale)) {
    return i18nState.locale
  }

  i18nState.locale = locale
  touchLocale()

  try {
    uni.setStorageSync(LOCALE_STORAGE_KEY, locale)
  } catch (error) {}

  applyHtmlLang(locale)
  // 先立即通知（语言选择器的选中态等同步 UI 先走），语言包 chunk 就绪后再通知一次完成重渲染
  listeners.forEach((listener) => listener(locale))
  ensureLocaleLoaded(locale)
  return i18nState.locale
}

export function onLocaleChange(listener) {
  if (typeof listener !== 'function') {
    return function noop() {}
  }

  listeners.push(listener)

  return function offLocaleChange() {
    const index = listeners.indexOf(listener)
    if (index > -1) {
      listeners.splice(index, 1)
    }
  }
}

export function t(key, params) {
  void i18nState.revision
  const localeMessage = getValue(messages[i18nState.locale], key)
  const fallbackMessage = getValue(messages[DEFAULT_LOCALE], key)
  // 空字符串是合法译文（比如西语不需要数量单位后缀），不能当成"缺失"回退到 key，
  // 否则页面上会直接显示 pc.help.countUnit 这种原始键名
  const message = isFilled(localeMessage)
    ? localeMessage
    : (isFilled(fallbackMessage) ? fallbackMessage : key)
  return formatMessage(message, params)
}

function isFilled(value) {
  return value !== undefined && value !== null
}

export function installI18n(app) {
  initLocale()

  const i18n = {
    t,
    setLocale,
    getLocale,
    getLocaleOptions,
    onLocaleChange,
    messages,
    defaultLocale: DEFAULT_LOCALE
  }

  if (app.config && app.config.globalProperties) {
    app.config.globalProperties.$t = t
    app.config.globalProperties.$setLocale = setLocale
    app.config.globalProperties.$getLocale = getLocale
    app.config.globalProperties.$getLocaleOptions = getLocaleOptions
  } else if (app.prototype) {
    app.prototype.$t = t
    app.prototype.$setLocale = setLocale
    app.prototype.$getLocale = getLocale
    app.prototype.$getLocaleOptions = getLocaleOptions
  }

  if (typeof app.provide === 'function') {
    app.provide('i18n', i18n)
  }

  if (typeof app.mixin === 'function') {
    app.mixin({
      data() {
        return {
          __localeVersion: 0
        }
      },
      created() {
        this.__offLocaleChange = onLocaleChange(() => {
          this.__localeVersion += 1
        })
      },
      beforeDestroy() {
        if (this.__offLocaleChange) {
          this.__offLocaleChange()
        }
      },
      beforeUnmount() {
        if (this.__offLocaleChange) {
          this.__offLocaleChange()
        }
      }
    })
  }

  return i18n
}
