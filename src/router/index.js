import { createRouter, createWebHistory } from 'vue-router'
import Main from '@/views/Main.vue'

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
  { path: 'tris', name: 'Tris', component: () => import('@/views/Tris.vue'), meta: { tab: 'tris', hideTabbar: true } }
]

const stackChildren = [
  { path: 'auth', name: 'Auth', component: page('auth/index'), meta: { hideTabbar: true } },
  { path: 'recharge', name: 'Recharge', component: page('recharge/index'), meta: { hideTabbar: true } },
  { path: 'withdraw', name: 'Withdraw', component: page('withdraw/index'), meta: { hideTabbar: true } },
  { path: 'messages', name: 'Messages', component: page('messages/index'), meta: { hideTabbar: true } },
  { path: 'settings', name: 'Settings', component: page('settings/index'), meta: { hideTabbar: true } },
  { path: 'profile', name: 'Profile', component: page('profile/index'), meta: { hideTabbar: true } },
  { path: 'vip', name: 'Vip', component: page('vip/index'), meta: { hideTabbar: true } },
  { path: 'games', name: 'Games', component: page('games/index'), meta: { hideTabbar: true } },
  { path: 'slot-games', name: 'SlotGames', component: page('slot-games/index'), meta: { hideTabbar: true } },
  { path: 'racing', name: 'Racing', component: page('racing/index'), meta: { hideTabbar: true } },
  { path: 'bet', name: 'Bet', component: page('bet/index'), meta: { hideTabbar: true } },
  { path: 'bet/step1', name: 'BetStep1', component: page('bet/mobileBetStep1'), meta: { hideTabbar: true } },
  { path: 'bet/step2', name: 'BetStep2', component: page('bet/mobileBetStep2'), meta: { hideTabbar: true } },
  { path: 'bet-records', name: 'BetRecords', component: page('bet-records/index'), meta: { hideTabbar: true } },
  { path: 'balance-records', name: 'BalanceRecords', component: page('balance-records/index'), meta: { hideTabbar: true } },
  { path: 'order-history', name: 'OrderHistory', component: page('order-history/index'), meta: { hideTabbar: true } },
  { path: 'payment-methods', name: 'PaymentMethods', component: page('payment-methods/index'), meta: { hideTabbar: true } },
  { path: 'customer-service', name: 'CustomerService', component: page('customer-service/index'), meta: { hideTabbar: true } },
  { path: 'play-rules', name: 'PlayRules', component: page('play-rules/index'), meta: { hideTabbar: true } },
  { path: 'promotions/detail', name: 'PromotionsDetail', component: page('promotions/detail'), meta: { hideTabbar: true } },
  { path: 'about', name: 'About', component: page('about/index'), meta: { hideTabbar: true } },
  { path: 'faq', name: 'Faq', component: page('faq/index'), meta: { hideTabbar: true } },
  { path: 'avatar', name: 'Avatar', component: page('avatar/index'), meta: { hideTabbar: true } },
  { path: 'realname', name: 'Realname', component: page('realname/index'), meta: { hideTabbar: true } },
  { path: 'redeem', name: 'Redeem', component: page('redeem/index'), meta: { hideTabbar: true } },
  { path: 'security', name: 'Security', component: page('security/index'), meta: { hideTabbar: true } },
  { path: 'security-faq', name: 'SecurityFaq', component: page('security-faq/index'), meta: { hideTabbar: true } },
  { path: 'change-login-pwd', name: 'ChangeLoginPwd', component: page('change-login-pwd/index'), meta: { hideTabbar: true } },
  { path: 'change-pay-pwd', name: 'ChangePayPwd', component: page('change-pay-pwd/index'), meta: { hideTabbar: true } },
  { path: 'responsible-gaming', name: 'ResponsibleGaming', component: page('responsible-gaming/index'), meta: { hideTabbar: true } },
  { path: 'results-history', name: 'ResultsHistory', component: page('results-history/index'), meta: { hideTabbar: true } },
  { path: 'go-game', name: 'GoGame', component: page('go-game/index'), meta: { hideTabbar: true } },
  { path: 'solo', name: 'Solo', component: page('solo/index'), meta: { hideTabbar: true } },
  { path: 'home-register-bonus', name: 'HomeRegisterBonus', component: page('home-register-bonus/index'), meta: { hideTabbar: true } },
  { path: 'home-turntable', name: 'HomeTurntable', component: page('home-turntable/index'), meta: { hideTabbar: true } },
  { path: 'q', name: 'Q', component: page('q/index'), meta: { hideTabbar: true } },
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
  scrollBehavior() {
    return { left: 0, top: 0 }
  }
})

export default router
