<template>
  <!-- 弹层模式挂到 body：宿主的 tab-panel 带 transform（页面切换滑动），
       会让 position: fixed 变成相对那块面板定位，弹层就铺不满屏 -->
  <teleport to="body" :disabled="!popup">
    <view :class="['rl-layer', popup && 'is-popup', closing && 'is-closing', isZhLocale && 'is-zh']">
      <!-- 遮罩：点一下等同关闭 -->
      <view class="rl-mask" @tap="closeSheet"></view>
      <view class="rl-panel">
        <!-- 弹窗本体：主视觉 + 右上角工具条（? 看规则 / X 关闭） -->
        <view class="rl-tools">
          <view class="fdp-icon-btn" @tap.stop="openRules">
            <svg class="fdp-icon-q" viewBox="0 0 8 12" fill="none" aria-hidden="true">
              <path
                  d="M2.77647 7.83896C2.44706 5.39221 5.78824 4.84675 5.78824 3.33507C5.78824 2.38442 5.03529 1.85455 3.79608 1.85455C2.83922 1.85455 2.0549 2.29091 1.28627 3.08571L0 1.91688C1.00392 0.763636 2.38431 0 4.06275 0C6.33726 0 8 1.05974 8 3.13247C8 5.40779 4.56471 5.68831 4.81569 7.83896H2.77647ZM3.81177 12C2.99608 12 2.41569 11.4234 2.41569 10.613C2.41569 9.8026 3.01177 9.24156 3.81177 9.24156C4.59608 9.24156 5.19216 9.8026 5.19216 10.613C5.19216 11.4234 4.59608 12 3.81177 12Z"
                  fill="currentColor"
              />
            </svg>
          </view>
          <view class="fdp-icon-btn" @tap.stop="closeSheet">
            <svg class="fdp-icon-x" viewBox="0 0 22.13335 22.13334" fill="none" aria-hidden="true">
              <path
                  d="M0.68131 0.675872C1.58985 -0.225356 3.06167 -0.225225 3.97029 0.675872L11.2555 7.90361L18.1629 1.05346C19.0712 0.153196 20.5434 0.15337 21.4519 1.05346C22.3605 1.95493 22.3605 3.41786 21.4519 4.31933L14.5473 11.1667L21.2474 17.8139C22.1556 18.7154 22.1557 20.1784 21.2474 21.0798C20.3388 21.9811 18.8642 21.9809 17.9555 21.0798L11.2555 14.4325L4.17762 21.4574C3.26909 22.3588 1.79731 22.3585 0.888646 21.4574C-0.0199905 20.5559 -0.0199905 19.0958 0.888646 18.1943L7.96648 11.1695L0.68131 3.93892C-0.226991 3.03742 -0.227215 1.57723 0.68131 0.675872Z"
                  fill="currentColor"
              />
            </svg>
          </view>
        </view>
        <!-- ── 主视觉：复刻 AFUN「Fondo De Alivio」弹窗（375×500 设计稿整体等比缩放） ── -->
        <view class="rl-hero" ref="hero" :style="{ '--hs': heroScale }">
          <view class="rl-stage">
            <image class="rl-logo" src="/static/home/kuisun/head_12.avif" mode="aspectFit"/>
            <view class="rl-copy">
              <!-- 数据没回来前不要显示「supera $0 / de 0%」这种假数字 -->
              <text v-if="loading" class="rl-copy-text rl-copy-loading">{{ $t('common.loading') }}</text>
              <text v-else class="rl-copy-text">{{ $t('lossReliefActivity.heroA') }}
                <text class="rl-hl">{{ heroLoss }}</text>
                {{ $t('lossReliefActivity.heroB') }}
                <text class="rl-hl">{{ heroRate }}</text>
                {{ $t('lossReliefActivity.heroC') }}
              </text>
            </view>
            <view class="rl-cta" @tap.stop="goDeposit">
              <text class="rl-cta-text">{{ $t('lossReliefActivity.deposit') }}</text>
            </view>
            <view class="rl-tip">
              <view class="rl-tip-mark">
                <svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g clip-path="url(#clip0_23250_42958)">
                    <path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12ZM24 12C24 18.6274 18.6274 24 12 24C5.37258 24 0 18.6274 0 12C0 5.37258 5.37258 0 12 0C18.6274 0 24 5.37258 24 12Z" fill="currentColor"></path>
                    <path d="M11.4244 13.475C11.4578 13.6574 11.554 13.8224 11.6962 13.9412C11.8384 14.0599 12.0177 14.125 12.2028 14.125C12.3879 14.125 12.5671 14.0599 12.7094 13.9412C12.8516 13.8224 12.9477 13.6574 12.9811 13.475L13.5 6.32498C13.4993 5.98042 13.3624 5.65018 13.1193 5.40654C12.8761 5.1629 12.5466 5.0257 12.2028 5.02498C12.0226 5.02943 11.8451 5.07045 11.6812 5.14556C11.5173 5.22067 11.3703 5.32831 11.249 5.46197C11.1277 5.59563 11.0348 5.75254 10.9758 5.92321C10.9167 6.09389 10.8928 6.27479 10.9055 6.45498L11.4244 13.475ZM12.2028 15.425C11.9462 15.425 11.6954 15.5012 11.4821 15.6441C11.2687 15.7869 11.1025 15.9899 11.0043 16.2275C10.9061 16.465 10.8804 16.7264 10.9305 16.9786C10.9805 17.2308 11.1041 17.4624 11.2855 17.6442C11.4669 17.826 11.6981 17.9498 11.9497 18C12.2013 18.0502 12.4622 18.0244 12.6992 17.926C12.9362 17.8276 13.1388 17.661 13.2814 17.4472C13.4239 17.2334 13.5 16.9821 13.5 16.725C13.5105 16.5515 13.4841 16.3778 13.4226 16.2154C13.3611 16.0529 13.2659 15.9053 13.1433 15.7825C13.0207 15.6596 12.8734 15.5642 12.7113 15.5026C12.5492 15.4409 12.3759 15.4145 12.2028 15.425Z" fill="currentColor"></path>
                  </g>
                  <defs>
                    <clipPath id="clip0_23250_42958">
                      <rect width="24" height="24" fill="currentColor"></rect>
                    </clipPath>
                  </defs>
                </svg>
              </view>
              <text class="rl-tip-text">{{ $t('lossReliefActivity.heroTip') }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- ── 规则面板：点 ? 从底部滑出（档位 + 条款） ── -->
      <view :class="['rl-rules-layer', rulesOpen && 'is-open']">
        <view class="rl-rules-mask" @tap="closeRules"></view>
        <view class="rl-rules-panel">
          <view class="rl-sheet-head">
            <view class="rl-sheet-grip"></view>
            <view class="rl-sheet-close" @tap="closeRules">
              <svg class="fdp-icon-x" viewBox="0 0 22.13335 22.13334" fill="none" aria-hidden="true">
                <path
                    d="M0.68131 0.675872C1.58985 -0.225356 3.06167 -0.225225 3.97029 0.675872L11.2555 7.90361L18.1629 1.05346C19.0712 0.153196 20.5434 0.15337 21.4519 1.05346C22.3605 1.95493 22.3605 3.41786 21.4519 4.31933L14.5473 11.1667L21.2474 17.8139C22.1556 18.7154 22.1557 20.1784 21.2474 21.0798C20.3388 21.9811 18.8642 21.9809 17.9555 21.0798L11.2555 14.4325L4.17762 21.4574C3.26909 22.3588 1.79731 22.3585 0.888646 21.4574C-0.0199905 20.5559 -0.0199905 19.0958 0.888646 18.1943L7.96648 11.1695L0.68131 3.93892C-0.226991 3.03742 -0.227215 1.57723 0.68131 0.675872Z"
                    fill="currentColor"
                />
              </svg>
            </view>

          </view>
          <view class="rl-sheet-body">
            <!-- 救济档位 -->
            <view class="rl-card">
              <view class="rl-card-head">
                <text class="rl-card-title">{{ $t('lossReliefActivity.levels') }}</text>
                <view class="rl-card-line"></view>
              </view>
              <view v-for="(level, index) in levels" :key="index" class="rl-tier">
                <view class="rl-tier-left">
                  <text class="rl-tier-label">{{ $t('lossReliefActivity.lossLimit') }}</text>
                  <text class="rl-tier-loss">{{ money(level.lossAmountLimit) }}</text>
                </view>
                <view class="rl-tier-arrow"></view>
                <view class="rl-tier-right">
                  <view class="rl-tier-rate">
                    <text class="rl-tier-rate-num">{{ rateNum(level) }}</text>
                    <text class="rl-tier-rate-unit">%</text>
                  </view>
                  <view class="rl-tier-tags">
                    <text v-if="maxNum(level) > 0" class="rl-tag">
                      {{ $t('lossReliefActivity.tierMax', {n: money(level.maxReliefAmount)}) }}
                    </text>
                    <text v-if="wagerNum(level) > 0" class="rl-tag">
                      {{ $t('lossReliefActivity.tierWager', {n: wagerNum(level)}) }}
                    </text>
                  </view>
                </view>
              </view>
              <view v-if="!levels.length" class="rl-empty">
                <text>—</text>
              </view>
            </view>

            <!-- 规则条款 -->
            <view class="rl-card rl-rules">
              <view class="rl-card-head">
                <text class="rl-card-title">{{ $t('lossReliefActivity.rules') }}</text>
                <view class="rl-card-line"></view>
              </view>
              <text class="rl-lead">{{ $t('lossReliefActivity.ruleLead') }}</text>
              <view class="rl-rule">
                <text class="rl-rule-head">{{ $t('lossReliefActivity.ruleLossTitle') }}</text>
                <view class="rl-rule-body">
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleLossBody') }}</text>
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleLossNote') }}</text>
                </view>
              </view>
              <view class="rl-rule">
                <text class="rl-rule-head">{{ $t('lossReliefActivity.rulePayTitle') }}</text>
                <view class="rl-rule-body">
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.rulePayTime') }}</text>
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.rulePayAmount') }}</text>
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.rulePayOnce') }}</text>
                </view>
              </view>
              <view class="rl-rule">
                <text class="rl-rule-head">{{ $t('lossReliefActivity.ruleTierTitle') }}</text>
                <view class="rl-rule-body">
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleTierHit') }}</text>
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleTierCap') }}</text>
                </view>
              </view>
              <view class="rl-rule">
                <text class="rl-rule-head">{{ $t('lossReliefActivity.ruleWithdrawTitle') }}</text>
                <view class="rl-rule-body">
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleWithdrawUse') }}</text>
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleWithdrawWager') }}</text>
                  <text class="rl-rule-line">{{ $t('lossReliefActivity.ruleWithdrawInvalid') }}</text>
                </view>
              </view>
              <view v-if="extraDescHtml" class="desc html-desc" v-html="extraDescHtml"></view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </teleport>
</template>

<script>
import {queryLossRelief} from '@/api/campaigns.js'
import {getLocale} from '@/i18n/index.js'
import {navigateToWithProgress, reLaunchWithProgress, startDualPageSlide} from '@/utils/route-progress.js'
import {openRecharge} from '@/utils/recharge-sheet.js'
import {getAuthSession} from '@/utils/auth-storage.js'
import View from "@/compat/UniView.vue";

/* 后台几个文案字段（activityName / description）是运营手填的**单语言**字符串，
   这条活动填的是中文。西语、英语页面直接显示就会穿帮（页头标题、页底描述都会是中文），
   所以统一在这里挡一道：非中文语种下，含中文的字段一律走 i18n 兜底。 */
const CJK_TEXT = /[\u3400-\u9FFF]/

function isChineseLocale() {
  return /^zh/i.test(String(getLocale() || ''))
}

/* 主视觉按 AFUN「Fondo De Alivio」弹窗的 375×500 设计稿绘制，
   内部全部用设计稿 px 绝对定位，再整体 scale 适配屏宽 —— 这样窄屏也不会错位。 */
const STAGE_WIDTH = 375

export default {
  components: {View},
  /* popup = 作为弹层使用（首页活动横幅 / 活动卡点开）：不自带页面栈，
     关闭只 emit('close') 交给宿主卸载；路由页直接用地址打开时不传，关掉走返回 */
  props: {
    popup: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      loading: true,
      info: {},
      heroScale: 1,
      rulesOpen: false,
      closing: false
    }
  },
  computed: {
    isZhLocale() {
      return isChineseLocale()
    },
    titleText() {
      const name = String(this.info.activityName || '').trim()
      if (name && (isChineseLocale() || !CJK_TEXT.test(name))) return name
      return this.$t('lossReliefActivity.title')
    },
    levels() {
      return Array.isArray(this.info.levels) ? this.info.levels : []
    },
    /* 弹窗那句「亏损超过 X，可得 Y%」的两个高亮值：取最低档门槛 + 档位比例区间 */
    heroLoss() {
      const list = this.levels
      if (!list.length) return this.money(0)
      const min = list.reduce((acc, lv) => {
        const v = Number(lv && lv.lossAmountLimit)
        return Number.isFinite(v) && (acc === null || v < acc) ? v : acc
      }, null)
      return this.money(min === null ? 0 : min)
    },
    heroRate() {
      const rates = this.levels
          .map((lv) => Number(lv && lv.reliefRate))
          .filter((v) => Number.isFinite(v))
      if (!rates.length) return '0%'
      const min = Math.min.apply(null, rates)
      const max = Math.max.apply(null, rates)
      return min === max ? min + '%' : min + '-' + max + '%'
    },
    extraDescHtml() {
      const raw = String(this.info.description || '').trim()
      if (!raw) return ''
      const text = raw.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
      const title = String(this.info.activityName || this.$t('lossReliefActivity.title')).trim()
      if (!text || text === title) return ''
      /* 这条活动的 description 就是中文「亏损救济金」，非中文语种下含中文就整段不渲染 */
      if (!isChineseLocale() && CJK_TEXT.test(text)) return ''
      return raw
    }
  },
  created() {
    this.load()
  },
  mounted() {
    this.updateHeroScale()
    if (typeof window !== 'undefined') window.addEventListener('resize', this.updateHeroScale)
  },
  beforeUnmount() {
    if (typeof window !== 'undefined') window.removeEventListener('resize', this.updateHeroScale)
  },
  onLoad() {
    if (!this.info || !Object.keys(this.info).length) this.load()
  },
  methods: {
    money(value) {
      const num = Number(value)
      const safe = Number.isFinite(num) ? num : 0
      return '$' + safe.toLocaleString('en-US', {
        minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2
      })
    },
    rateNum(level) {
      const rate = Number(level && level.reliefRate)
      return Number.isFinite(rate) ? rate : 0
    },
    maxNum(level) {
      const max = Number(level && level.maxReliefAmount)
      return Number.isFinite(max) ? max : 0
    },
    wagerNum(level) {
      const wager = Number(level && level.betAmountLimit)
      return Number.isFinite(wager) ? wager : 0
    },
    /* 设计稿是 375 宽，屏宽 / 375 就是缩放比；上限不锁死，宽屏时图正好铺满 */
    updateHeroScale() {
      let el = this.$refs.hero
      if (el && el.$el) el = el.$el
      let width = el && el.clientWidth
      if (!width && typeof document !== 'undefined') {
        const node = document.querySelector('.rl-hero')
        width = node ? node.clientWidth : 0
      }
      if (!width) return
      this.heroScale = Math.round((width / STAGE_WIDTH) * 10000) / 10000
    },
    /* 点「?」：规则面板从底部滑出（面板里可滚动看档位与条款） */
    openRules() {
      this.rulesOpen = true
    },
    closeRules() {
      this.rulesOpen = false
    },
    /* 点「Depositar」：和首充弹窗 first-deposit-popup.vue 的 goRecharge() 完全一致：
       ① 立刻关掉自己（$emit('close')，不等下滑退场动画）
       ② 未登录 → 跳注册整页 /auth?mode=register（不就地弹登录层）
       ③ 已登录 → 直接拉起充值面板
       救济金没有档位可选，所以省掉首充那步 saveRechargePrefillAmount。 */
    goDeposit() {
      if (this.popup) this.$emit('close')
      const session = getAuthSession()
      if (!session || !session.token) {
        navigateToWithProgress({url: '/auth?mode=register'})
        return
      }
      openRecharge()
    },
    load() {
      this.loading = true
      queryLossRelief()
          .then((data) => {
            this.info = data || {}
          })
          .catch(() => {
            this.info = {}
          })
          .finally(() => {
            this.loading = false
            /* 数据回来后主视觉才真正撑开，此时再量一次 */
            this.$nextTick(() => this.updateHeroScale())
          })
    },
    /* 关闭：先播下滑退场（200ms），再收尾。
       弹层模式只 emit('close')，不碰路由——关掉还停在原页面原位置；
       路由页模式（外部链接直接打开）才返回 */
    closeSheet() {
      if (this.closing) return
      this.closing = true
      clearTimeout(this._closeTimer)
      this._closeTimer = setTimeout(() => {
        this._closeTimer = null
        if (this.popup) {
          this.$emit('close')
          this.closing = false
          return
        }
        this.goBack()
      }, 200)
    },
    goBack() {
      startDualPageSlide('back')
      reLaunchWithProgress({url: '/home'})
    }
  },
  beforeDestroy() {
    clearTimeout(this._closeTimer)
  },
  beforeUnmount() {
    clearTimeout(this._closeTimer)
  }
}
</script>

<style scoped>
@import './campaign-detail.css';

/* =====================================================================
 * 亏损救济金：复刻 AFUN「Fondo De Alivio」弹窗（红金）
 *   弹窗本体 = 主视觉（contact 插图 + head_12 艺术字 + 说明块 + 金黄色按钮 + 黄提示）
 *   右上角 = 「?」开规则面板、「×」关闭；规则（档位 + 条款）从底部滑出
 * ===================================================================== */

.rl-layer {
  --rl-gold: #53B2F6;
  --rl-gold-light: #9EEDFD;
  --rl-gold-deep: #3687C1;
  --rl-ink: #155989;
  --rl-green: #2DEE88;

  /* 整层固定铺满：弹层模式要压过首页 PWA 安装条(101)与 tabbar；
     路由页直接打开时同样当弹窗呈现，视觉和入口点开完全一致 */
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* 垂直居中当卡片弹窗：内容只有主视觉那么高，贴底会留一大片黑；
     小屏（568）面板高 417，居中也不会顶到上下边 */
  justify-content: center;
  overflow: hidden;
  color: var(--th-tx, #E8E8EB);
}

/* 遮罩铺满：占满屏时基本看不见，退场那 200ms 会露出来，点击也能关 */
.rl-mask {
  position: absolute;
  inset: 0;
  z-index: 0;
  /* 只压一层很淡的暗色，**不做模糊**：
     模糊（backdrop-filter）在透明弹窗下就是一片糊，参考首存弹窗的观感是
     背后页面原样清晰、弹窗直接浮在上面。0.22 只为了让黄色提示字有依托 */
  background: radial-gradient(88% 96% at 50% 48%, rgba(4, 6, 10, 0.9) 0%, rgba(4, 6, 10, 0.84) 46%, rgba(4, 6, 10, 0.46) 76%, rgba(4, 6, 10, 0) 100%) no-repeat;
  animation: rl-mask-in 0.24s ease both;
}

/* 弹窗面板：贴底、圆角顶、高度随主视觉走（不硬撑满屏，避免插图被拉长） */
.rl-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  /* 平板上不限宽会顶到天花板上，限宽居中更像弹窗 */
  max-width: 560px;
  max-height: 100%;
  margin: 0 auto;
  /* 面板本身不铺任何底色：素材是透明 PNG/AVIF，图浮在遮罩上，
     不要再给一层黑卡片框（那会在图四周画出一个矩形） */
  background: transparent;
  animation: rl-sheet-up 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
  will-change: transform;
}

.rl-layer.is-closing .rl-panel {
  animation: rl-sheet-down 0.2s ease-in both;
}

.rl-layer.is-closing .rl-mask {
  animation: rl-mask-out 0.2s ease-in both;
}

@keyframes rl-sheet-up {
  from {
    transform: translateY(100%);
  }

  to {
    transform: translateY(0);
  }
}

@keyframes rl-sheet-down {
  from {
    transform: translateY(0);
  }

  to {
    transform: translateY(100%);
  }
}

@keyframes rl-mask-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes rl-mask-out {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

/* ── 右上角工具条：「?」看规则、「×」关闭 ──────────────── */
/* 单独占一条，不压在插图上：插图顶部就是艺术字，按钮浮上去会打架 */
.rl-tools {
  top: 30px;
  left: -40px;
  position: relative;
  z-index: 3;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14rpx;
  height: 90rpx;
  padding: 0 26rpx;
  box-sizing: border-box;
  /* 工具条也不铺底：两个圆钮直接浮在遮罩上，
     和主视觉之间不留任何色块接缝 */
  background: transparent;
}

.fdp-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 49rpx;
  height: 49rpx;
  border-radius: 8rpx;
  background: rgba(255, 255, 255, 0.16);
  color: #FFFFFF;
}

.fdp-icon-q {
  width: 16rpx;
  height: 25rpx;
}

.fdp-icon-x {
  width: 21rpx;
  height: 21rpx;
}

/* ── 主视觉 ─────────────────────────────────────────── */
/* 375×500 设计稿：背景图 1:1 铺在顶部、下方 1/3 留白给文案与按钮。
   宽度铺满弹窗面板（原先是撑出页面内边距贴边，现在面板本身就是贴边的）。 */
.rl-hero {
  position: relative;
  flex: 0 0 auto;
  width: 100%;
  /* 设计稿 375×500，但底部 440 之后是参考弹窗留给关闭按钮的空白，
     本页用不到，裁掉后弹窗更紧凑（stage 仍按 500 布局，多余部分被 overflow 裁切） */
  aspect-ratio: 375 / 445;
  overflow: hidden;
  /* 背景不模糊（用户要求背后页面原样清晰），所以给弹窗内容垫一层
     **中心浓、边缘完全淡出的椭圆暗雾**：既托住标题/文案/提示，
     又不会像实色卡片那样在图上画出一个矩形边界 */
  background: radial-gradient(120% 62% at 50% 78%, rgba(70, 172, 245, 0.1) 0%, rgba(70, 172, 245, 0) 62%) no-repeat,
  url('/static/home/kuisun/contact.avif') top center / contain no-repeat
}

.rl-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 375px;
  height: 500px;
  transform: scale(var(--hs, 1));
  transform-origin: top left;
}

/* 艺术字标题：设计稿 h 57 / top 20 / 宽自适应居中 */
.rl-logo {
  position: absolute;
  top: 20px;
  left: 50%;
  width: 311px;
  height: 57px;
  transform: translateX(-50%);
}

/* 说明块：底图 text_bg.avif（1110×345，玫红胶囊 + 左右两枚金币）。
   width 306 按图比例算出高 95；左右各留 42px 内边距，让文字避开图两端的金币 */
.rl-copy {
  position: absolute;
  top: 230px;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 300px;
  height: 95px;
  padding: 0 42px;
  box-sizing: border-box;
  border: 0;
  border-radius: 0;
  background: transparent url('/static/home/kuisun/text_bg.avif') center / 100% 100% no-repeat;
  transform: translateX(-50%);
}

.rl-copy-text {
  display: block;
  color: #FFFFFF;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.36;
  text-align: center;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
}

/* 加载态：等接口回来时先占位，避免「$0 / 0%」闪一下 */
.rl-copy-loading {
  color: rgba(255, 255, 255, 0.55);
  font-weight: 600;
  letter-spacing: 1px;
}

/* 动态值高亮：抄参考弹窗的荧光绿，在红金底上最跳。
   nowrap 是必须的——否则 "10-30%" 会在连字符处折行，末行只剩 "30%." */
.rl-hl {
  color: var(--rl-green);
  font-weight: 800;
  white-space: nowrap;
}

/* ── 规则面板：点「?」从底部滑出 ───────────────────── */
.rl-rules-layer {
  position: absolute;
  inset: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  /* 收起时不吃点击（否则透明的它会把「?」「×」和充值按钮全挡住） */
  pointer-events: none;
}

.rl-rules-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  opacity: 0;
  transition: opacity 0.26s ease;
}

.rl-rules-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  max-height: 86%;
  overflow: hidden;
  border-top: 1rpx solid rgba(83, 178, 246, 0.18);
  border-radius: 24rpx 24rpx 0 0;
  background: linear-gradient(180deg, #13171D 0%, #0E1012 100%);
  box-shadow: 0 -18rpx 60rpx rgba(0, 0, 0, 0.62);
  transform: translateY(100%);
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.rl-rules-layer.is-open {
  pointer-events: auto;
}

.rl-rules-layer.is-open .rl-rules-mask {
  opacity: 1;
}

.rl-rules-layer.is-open .rl-rules-panel {
  transform: translateY(0);
}

/* 头部只留拖拽条 + 小关闭：参考图这一屏是直接进「Niveles」卡，
   写个「Reglas」大标题会和下面条款卡的标题重复，反而更乱 */
.rl-sheet-head {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 56rpx;
  padding-top: 10rpx;
}

.rl-sheet-grip {
  width: 72rpx;
  height: 8rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.18);
}

.rl-sheet-close {
  position: absolute;
  top: 12rpx;
  right: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 54rpx;
  height: 54rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
}

.rl-sheet-close:active {
  background: rgba(255, 255, 255, 0.14);
}

/* 面板内容自己滚（不用 scroll-view：本工程不是 uni-app，那个标签不生效） */
.rl-sheet-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 8rpx 24rpx calc(40rpx + env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

/* 充值按钮：参考原渐变（浅金→亮黄→金→浅金），字用深红棕 */
.rl-cta {
  position: absolute;
  top: 325px;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 220px;
  height: 40px;
  border-radius: 8px;
  background: linear-gradient(180deg, #B1F0FD 0%, #5FE1FB 48.08%, #3CA8F5 53.37%, #5DB6F6 96.15%, #AEF0FD 100%);
  box-shadow: 0 6px 14px rgba(18, 108, 172, 0.32);
  transform: translateX(-50%);
}

.rl-cta-text {
  color: var(--rl-ink);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.rl-cta:active {
  filter: brightness(0.95);
}

/* 底部黄提示：圆形感叹号 + 一行说明 */
.rl-tip {
  position: absolute;
  top: 380px;
  left: 50%;
  transform: translateX(-50%);

  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;

  width: 90%;
  padding: 0 48px;
  box-sizing: border-box;
}

.rl-tip-mark {
  flex: 0 0 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-top: 10px;
  color: #0C8CE7;
}


.rl-tip-text {
  color: #0C8CE7;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
}

/* ── 卡片（档位 / 规则） ────────────────────────────── */
.rl-card {
  position: relative;
  margin-top: 22rpx;
  padding: 26rpx 26rpx 28rpx;
  border: 1rpx solid rgba(86, 223, 251, 0.16);
  border-radius: 20rpx;
  background: radial-gradient(120% 70% at 92% 0%, rgba(85, 179, 246, 0.09) 0%, rgba(85, 179, 246, 0) 62%),
  linear-gradient(180deg, rgba(20, 25, 33, 0.94) 0%, rgba(14, 16, 18, 0.96) 100%);
  box-shadow: inset 0 1rpx 0 rgba(160, 237, 253, 0.1),
  0 18rpx 40rpx -26rpx rgba(0, 0, 0, 0.95);
}

.rl-card-head {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.rl-card-title {
  flex: 0 0 auto;
  color: var(--rl-gold-light);
  font-size: 30rpx;
  font-weight: 800;
  font-style: italic;
  letter-spacing: 0.5rpx;
}

.is-zh .rl-card-title {
  font-style: normal;
}

.rl-card-line {
  flex: 1;
  height: 1rpx;
  background: linear-gradient(90deg, rgba(83, 178, 246, 0.42), rgba(83, 178, 246, 0));
}

/* 档位行 */
.rl-tier {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-top: 16rpx;
  padding: 20rpx 22rpx;
  border: 1rpx solid rgba(86, 223, 251, 0.12);
  border-radius: 14rpx;
  background: linear-gradient(180deg, rgba(86, 223, 251, 0.075) 0%, rgba(86, 223, 251, 0.02) 100%);
}

.rl-tier-left {
  flex: 1 1 auto;
  min-width: 0;
}

.rl-tier-label {
  display: block;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.52);
  font-size: 21rpx;
  letter-spacing: 0.3rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.rl-tier-loss {
  display: block;
  margin-top: 6rpx;
  color: var(--rl-gold-light);
  font-size: 36rpx;
  font-weight: 800;
  line-height: 1.1;
}

/* 中间分隔：从细三角改成一条渐隐竖线，比小三角更容易被看见，也不抢数字 */
.rl-tier-arrow {
  flex: 0 0 auto;
  width: 1rpx;
  height: 44rpx;
  background: linear-gradient(180deg, rgba(83, 178, 246, 0) 0%, rgba(83, 178, 246, 0.34) 50%, rgba(83, 178, 246, 0) 100%);
}

.rl-tier-right {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6rpx;
}

.rl-tier-rate {
  display: flex;
  align-items: baseline;
  gap: 2rpx;
  color: var(--rl-gold);
}

.rl-tier-rate-num {
  font-size: 46rpx;
  font-weight: 800;
  font-style: italic;
  line-height: 1;
  text-shadow: 0 0 18rpx rgba(70, 172, 245, 0.28);
}

.rl-tier-rate-unit {
  font-size: 24rpx;
  font-weight: 700;
  line-height: 1;
}

.rl-tier-tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8rpx;
}

.rl-tag {
  padding: 3rpx 12rpx;
  border: 1rpx solid rgba(86, 223, 251, 0.22);
  border-radius: 999rpx;
  background: rgba(86, 223, 251, 0.1);
  color: rgba(158, 237, 253, 0.88);
  font-size: 20rpx;
  white-space: nowrap;
}

.rl-empty {
  padding: 24rpx 0 6rpx;
  color: rgba(255, 255, 255, 0.4);
  font-size: 24rpx;
  text-align: center;
}

/* ── 规则 ───────────────────────────────────────────── */
.rl-lead {
  display: block;
  margin-top: 16rpx;
  padding-bottom: 14rpx;
  border-bottom: 1rpx solid rgba(86, 223, 251, 0.14);
  color: var(--rl-gold-light);
  font-size: 25rpx;
  font-weight: 700;
  line-height: 1.5;
}

.rl-rule {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-top: 18rpx;
}

.rl-rule-head {
  padding-left: 14rpx;
  border-left: 4rpx solid rgba(83, 178, 246, 0.72);
  color: rgba(255, 255, 255, 0.94);
  font-size: 26rpx;
  font-weight: 700;
  line-height: 1.4;
}

.rl-rule-body {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  padding-left: 18rpx;
}

.rl-rule-line {
  color: rgba(255, 255, 255, 0.62);
  font-size: 23rpx;
  font-weight: 400;
  line-height: 1.66;
}
</style>
