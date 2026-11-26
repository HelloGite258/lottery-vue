import { createRouter, createWebHistory } from 'vue-router'
import Main from '@/views/Main.vue'
import { installPopNavigationTracker } from '@/utils/pop-navigation.js'

// 必须在 createWebHistory 注册 popstate 之前挂上：iOS 左右滑手势走的是
// 浏览器前进/后退，要能识别出来才能跳过转场（否则缓存页会淡入一遍，像刷新）。
installPopNavigationTracker()

const pageModules = import.meta.glob('../pages/**/*.vue')

function page(file) {
  return pageModules[`../pages/${file}.vue`]
}

const tabChildren = [
  { path: 'home', name: 'Home', component: () => import('@/views/Home.vue'), meta: { tab: 'home' } },
  { path: 'agent', name: 'Agent', component: () => import('@/views/Agent.vue'), meta: { tab: 'agent' } },
  { path: 'account', name: 'Account', component: () => import('@/views/Account.vue'), meta: { tab: 'account' } },
  { path: 'promotions', name: 'Promotions', component: () => import('@/views/Promotions.vue'), meta: { tab: 'promotions' } },
  { path: 'results', name: 'Results', component: () => import('@/views/Results.vue'), meta: { tab: 'results' } },
  { path: 'tris', name: 'Tris', component: () => import('@/views/Tris.vue'), meta: { tab: 'tris', hideTabbar: true } },
  { path: 'live', name: 'Live', component: page('live/index'), meta: { tab: 'live' } }
]

const stackChildren = [
  { path: 'auth', name: 'Auth', component: page('auth/index'), meta: { hideTabbar: true } },
  { path: 'recharge', name: 'Recharge', component: page('recharge/index'), meta: { hideTabbar: true } },
  { path: 'withdraw', name: 'Withdraw', component: page('withdraw/index'), meta: { hideTabbar: true } },
  { path: 'messages', name: 'Messages', component: page('messages/index'), meta: { hideTabbar: true } },
  // 在线聊天室（大厅 + 群主群，当前为纯界面，未接接口）
  { path: 'chat', name: 'Chat', component: page('chat/index'), meta: { hideTabbar: true } },
  { path: 'settings', name: 'Settings', component: page('settings/index'), meta: { hideTabbar: true } },
  { path: 'profile', name: 'Profile', component: page('profile/index'), meta: { hideTabbar: true } },
  { path: 'vip', name: 'Vip', component: page('vip/index'), meta: { hideTabbar: true } },
  // VIP 等级权益独立页（照活动中心 VIP 面板的折叠列表版式单独承载，不改原活动页）
  { path: 'vip-levels', name: 'VipLevels', component: page('vip-levels/index'), meta: { hideTabbar: true } },
  { path: 'games', name: 'Games', component: page('games/index'), meta: { hideTabbar: true } },
  { path: 'slot-games', name: 'SlotGames', component: page('slot-games/index'), meta: { hideTabbar: true } },
  // 我的游戏库：历史记录 / 收藏（本地缓存），?tab=history|favorite
  { path: 'game-library', name: 'GameLibrary', component: page('game-library/index'), meta: { hideTabbar: true } },
  { path: 'racing', name: 'Racing', component: page('racing/index'), meta: { hideTabbar: true } },
  { path: 'bet', name: 'Bet', component: page('bet/index'), meta: { hideTabbar: true } },
  { path: 'bet/step2', name: 'BetStep2', component: page('bet/mobileBetStep2'), meta: { hideTabbar: true } },
  { path: 'bet-records', name: 'BetRecords', component: page('bet-records/index'), meta: { hideTabbar: true } },
  { path: 'balance-records', name: 'BalanceRecords', component: page('balance-records/index'), meta: { hideTabbar: true } },
  { path: 'order-history', name: 'OrderHistory', component: page('order-history/index'), meta: { hideTabbar: true } },
  { path: 'payment-methods', name: 'PaymentMethods', component: page('payment-methods/index'), meta: { hideTabbar: true } },
  { path: 'customer-service', name: 'CustomerService', component: page('customer-service/index'), meta: { hideTabbar: true } },
  { path: 'play-rules', name: 'PlayRules', component: page('play-rules/index'), meta: { hideTabbar: true } },
  { path: 'promotions/detail', name: 'PromotionsDetail', component: page('promotions/detail'), meta: { hideTabbar: true } },
  // 常见问题已并入「客服与帮助」页，旧路径保留重定向，避免历史链接 404
  { path: 'faq', name: 'Faq', redirect: '/customer-service', meta: { hideTabbar: true } },
  { path: 'avatar', name: 'Avatar', component: page('avatar/index'), meta: { hideTabbar: true } },
  { path: 'realname', name: 'Realname', component: page('realname/index'), meta: { hideTabbar: true } },
  { path: 'redeem', name: 'Redeem', component: page('redeem/index'), meta: { hideTabbar: true } },
  { path: 'security', name: 'Security', component: page('security/index'), meta: { hideTabbar: true } },
  // 常见安全问题已并入「客服与帮助」页的常见问题，旧路径保留重定向，避免历史链接 404
  { path: 'security-faq', name: 'SecurityFaq', redirect: '/customer-service', meta: { hideTabbar: true } },
  { path: 'change-login-pwd', name: 'ChangeLoginPwd', component: page('change-login-pwd/index'), meta: { hideTabbar: true } },
  { path: 'change-pay-pwd', name: 'ChangePayPwd', component: page('change-pay-pwd/index'), meta: { hideTabbar: true } },
  { path: 'results-history', name: 'ResultsHistory', component: page('results-history/index'), meta: { hideTabbar: true } },
  { path: 'go-game', name: 'GoGame', component: page('go-game/index'), meta: { hideTabbar: true } },
  { path: 'solo', name: 'Solo', component: page('solo/index'), meta: { hideTabbar: true } },
  { path: 'q', name: 'Q', component: page('q/index'), meta: { hideTabbar: true } },
  { path: 'hispazoo', name: 'Hispazoo', component: page('hispazoo/index'), meta: { hideTabbar: true } },
  { path: 'activity/vip', name: 'ActivityVip', component: page('activity/detail/VipActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/sign-in', name: 'ActivitySignIn', component: page('activity/detail/SignInActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/register-gift', name: 'ActivityRegisterGift', component: page('activity/detail/RegisterGiftActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/invite-chest', name: 'ActivityInviteChest', component: page('activity/detail/InviteChestActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/first-deposit', name: 'ActivityFirstDeposit', component: page('activity/detail/FirstDepositActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/loss-relief', name: 'ActivityLossRelief', component: page('activity/detail/LossReliefActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/betting-wheel', name: 'ActivityBettingWheel', component: page('activity/detail/BettingWheelActiveDetail'), meta: { hideTabbar: true } },
  { path: 'activity/red-money', name: 'ActivityRedMoney', component: page('activity/detail/RedMoneyActiveDetail'), meta: { hideTabbar: true } }
]

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'main',
      component: Main,
      redirect: '/home',
      children: [
        ...tabChildren,
        ...stackChildren
      ]
    },
    { path: '/:pathMatch(.*)*', redirect: '/home' }
  ],
  scrollBehavior(to, from, savedPosition) {
    // 前进/后退（含 iOS 左右滑手势）：回到浏览器记住的位置，避免「跳回顶部」
    // 被当成重新加载了页面。普通跳转仍然从顶部开始。
    if (savedPosition) return savedPosition
    return { left: 0, top: 0 }
  }
})

export default router
