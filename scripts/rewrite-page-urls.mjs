import fs from 'fs'
import path from 'path'

const root = path.resolve('src')
const aliases = {
  '/pages/index/index': '/home',
  '/pages/invite/index': '/agent',
  '/pages/account/index': '/account',
  '/pages/activity/index': '/promotions',
  '/pages/results/index': '/results',
  '/pages/bet/mobileBetStep2': '/tris',
  '/pages/auth/index': '/auth',
  '/pages/recharge/index': '/recharge',
  '/pages/withdraw/index': '/withdraw',
  '/pages/messages/index': '/messages',
  '/pages/settings/index': '/settings',
  '/pages/profile/index': '/profile',
  '/pages/vip/index': '/vip',
  '/pages/games/index': '/games',
  '/pages/slot-games/index': '/slot-games',
  '/pages/racing/index': '/racing',
  '/pages/bet/index': '/bet',
  '/pages/bet/mobileBetStep1': '/bet/step1',
  '/pages/bet-records/index': '/bet-records',
  '/pages/balance-records/index': '/balance-records',
  '/pages/order-history/index': '/order-history',
  '/pages/payment-methods/index': '/payment-methods',
  '/pages/customer-service/index': '/customer-service',
  '/pages/play-rules/index': '/play-rules',
  '/pages/promotions/index': '/promotions',
  '/pages/promotions/detail': '/promotions/detail',
  '/pages/about/index': '/about',
  '/pages/faq/index': '/faq',
  '/pages/avatar/index': '/avatar',
  '/pages/realname/index': '/realname',
  '/pages/redeem/index': '/redeem',
  '/pages/security/index': '/security',
  '/pages/security-faq/index': '/security-faq',
  '/pages/change-login-pwd/index': '/change-login-pwd',
  '/pages/change-pay-pwd/index': '/change-pay-pwd',
  '/pages/responsible-gaming/index': '/responsible-gaming',
  '/pages/results-history/index': '/results-history',
  '/pages/go-game/index': '/go-game',
  '/pages/solo/index': '/solo',
  '/pages/home-register-bonus/index': '/home-register-bonus',
  '/pages/home-turntable/index': '/home-turntable',
  '/pages/q/index': '/q',
  '/pages/activity/detail/VipActiveDetail': '/activity/vip',
  '/pages/activity/detail/SignInActiveDetail': '/activity/sign-in',
  '/pages/activity/detail/RegisterGiftActiveDetail': '/activity/register-gift',
  '/pages/activity/detail/InviteChestActiveDetail': '/activity/invite-chest',
  '/pages/activity/detail/FirstDepositActiveDetail': '/activity/first-deposit',
  '/pages/activity/detail/LossReliefActiveDetail': '/activity/loss-relief',
  '/pages/activity/detail/BettingWheelActiveDetail': '/activity/betting-wheel'
}

const keys = Object.keys(aliases).sort((a, b) => b.length - a.length)

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name)
    const st = fs.statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.(js|vue)$/.test(name)) out.push(p)
  }
  return out
}

const skipFiles = new Set([
  path.normalize(path.join(root, 'utils/route-map.js')),
  path.normalize(path.join(root, 'router/index.js'))
])

const changed = []

for (const file of walk(root)) {
  if (skipFiles.has(path.normalize(file))) continue
  let code = fs.readFileSync(file, 'utf8')
  const original = code
  const holes = []

  const protect = (re) => {
    code = code.replace(re, (m) => {
      const i = holes.length
      holes.push(m)
      return `__HOLE_${i}__`
    })
  }

  protect(/@\/pages\/[A-Za-z0-9_./-]*/g)
  protect(/from\s+['"][^'"]*pages\/[^'"]*['"]/g)
  protect(/import\s*\(\s*['"][^'"]*pages\/[^'"]*['"]\s*\)/g)
  protect(/\.\.\/pages\//g)
  protect(/['"]@\/pages\//g)

  for (const oldPath of keys) {
    const neu = aliases[oldPath]
    const re1 = new RegExp(oldPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
    code = code.replace(re1, neu)
    const bare = oldPath.slice(1)
    const re2 = new RegExp(`(?<![\\w/@.])${bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g')
    code = code.replace(re2, neu.slice(1))
  }

  code = code.replace(/\/pages\/([a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*)\/index\b/g, '/$1')
  code = code.replace(/\/pages\/([a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*)\b/g, '/$1')

  code = code.replace(/__HOLE_(\d+)__/g, (_, i) => holes[Number(i)])

  if (code !== original) {
    fs.writeFileSync(file, code)
    changed.push(path.relative(root, file).replace(/\\/g, '/'))
  }
}

console.log(`changed ${changed.length} files`)
console.log(changed.join('\n'))
