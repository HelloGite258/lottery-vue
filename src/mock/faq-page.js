import { replaceBrandName } from '@/utils/site-brand.js'

// 常见问题：只保留运营指定的三条（提现延迟补偿 / 兑换码 / 每日首充钱包活动），
// 其余历史条目已下线。三语各一套，顺序保持一致。
//
// 另附「账户与安全」问答组（原独立页 /security-faq 的内容），
// 由客服与帮助页在常见问题卡片下方分组展示，三语同样保持顺序一致。
const esItems = [
  {
    question: '¿Qué es la compensación por demora en retiros?',
    answer: 'Es una compensación que se otorga a los usuarios cuyas solicitudes de retiro se retrasan o no se acreditan dentro del plazo de procesamiento indicado por la plataforma debido a problemas relacionados con la plataforma.'
  },
  {
    question: '¿Cómo uso un código de canje?',
    answer: 'Mantente al día siguiendo nuestros canales oficiales de Telegram, Facebook e Instagram para conseguir los códigos de canje más recientes. Después, entra a la página de Código de canje, ingresa un código válido y envíalo. La recompensa correspondiente se acreditará en tu cuenta al instante.'
  },
  {
    question: '¿Qué es el evento diario de primer depósito?',
    answer: 'Es un evento diario en el que puedes obtener recompensas exclusivas de billetera al realizar tu primer depósito de cada día.'
  }
]

const zhItems = [
  {
    question: '什么是提现延迟补偿？',
    answer: '这是针对因平台原因导致提现请求延迟、或未在平台承诺的处理时限内到账的用户所提供的补偿。'
  },
  {
    question: '如何使用兑换码？',
    answer: '关注我们官方的 Telegram、Facebook 和 Instagram 渠道，及时获取最新的兑换码。然后进入「兑换码」页面，输入有效兑换码并提交，对应奖励会立即存入你的账户。'
  },
  {
    question: '每日首充钱包活动是什么？',
    answer: '这是一个每日活动，每天完成首笔充值即可获得专属钱包奖励。'
  }
]

const enItems = [
  {
    question: 'What Is Withdrawal Delay Compensation?',
    answer: "This is compensation provided to users whose withdrawal requests are delayed or not credited within the platform's stated processing time due to platform-related issues."
  },
  {
    question: 'How Do I Use A Redemption Code?',
    answer: 'Make sure to stay updated by following our official Telegram, Facebook, and Instagram channels to get the latest redemption codes. Then go to the Redemption Code page, enter a valid code, and submit it. The corresponding reward will be credited to your account instantly.'
  },
  {
    question: 'What Is The Daily First Deposit Wallet Event?',
    answer: 'It is a daily event where you can get exclusive wallet rewards by making your first deposit each day.'
  }
]

// 账户与安全问答（7 条，顺序：支付密码 → 找回密码 → 绑定方式 → 实名 → 信息保护 → 诈骗 → 异常登录）
const zhSecurityItems = [
  {
    key: 'pay-password',
    question: '为什么建议设置支付密码？',
    answer: '支付密码用于资金相关操作的二次验证。即使登录密码泄露，未通过支付密码验证也更难完成提现、转账等敏感操作。'
  },
  {
    key: 'forgot-password',
    question: '忘记登录密码或支付密码怎么办？',
    answer: '请优先使用已绑定的手机号或邮箱找回。找回后建议立即修改密码，并检查手机号、邮箱、实名信息是否仍为本人持有。'
  },
  {
    key: 'bind-phone-email',
    question: '绑定手机号和邮箱有什么作用？',
    answer: '手机号和邮箱可用于登录验证、找回密码、接收账户变动提醒。建议至少绑定一种常用联系方式，并保持可正常接收验证码。'
  },
  {
    key: 'real-name',
    question: '实名认证会影响账户安全吗？',
    answer: '实名认证有助于确认账户归属，降低被盗号后恶意修改资料的风险，也便于处理提现、风控核验等场景。'
  },
  {
    key: 'info-protection',
    question: '平台如何保护我的个人信息？',
    answer: '平台会对账户资料、联系方式、实名信息等敏感数据进行必要的安全保护。请不要在非官方页面填写个人信息，也不要把验证码、身份证件照片或账户截图发送给陌生人。'
  },
  {
    key: 'scam',
    question: '如何识别冒充客服的诈骗？',
    answer: '平台客服不会索要登录密码、支付密码、短信验证码，也不会要求你向私人账户转账。遇到可疑链接、二维码或转账要求，请停止操作并联系官方客服核实。'
  },
  {
    key: 'device',
    question: '发现异常登录应该怎么处理？',
    answer: '请立即修改登录密码和支付密码，确认绑定手机号、邮箱是否被篡改，并联系官方客服反馈异常情况。'
  }
]

const enSecurityItems = [
  {
    key: 'pay-password',
    question: 'Why should I set a payment password?',
    answer: 'A payment password adds a second verification step for fund-related actions. It helps protect withdrawals and other sensitive operations even if your login password is exposed.'
  },
  {
    key: 'forgot-password',
    question: 'What should I do if I forget a password?',
    answer: 'Use your bound phone or email to recover it first. After recovery, change your password and confirm that your phone, email, and identity details still belong to you.'
  },
  {
    key: 'bind-phone-email',
    question: 'Why bind my phone and email?',
    answer: 'They help with login verification, password recovery, and important account notifications. Keep at least one frequently used contact method available.'
  },
  {
    key: 'real-name',
    question: 'Does identity verification improve security?',
    answer: 'Yes. It helps confirm account ownership and supports withdrawal checks, risk review, and account recovery scenarios.'
  },
  {
    key: 'info-protection',
    question: 'How is my personal information protected?',
    answer: 'Sensitive account details, contact information, and identity data are protected with necessary security measures. Do not enter personal information on unofficial pages or send verification codes, ID photos, or account screenshots to strangers.'
  },
  {
    key: 'scam',
    question: 'How can I spot fake support scams?',
    answer: 'Support will never ask for your login password, payment password, SMS codes, or private transfers. Stop immediately if you receive suspicious links, QR codes, or payment requests.'
  },
  {
    key: 'device',
    question: 'What if I notice abnormal login activity?',
    answer: 'Change your login and payment passwords immediately, check whether your phone or email was changed, and contact official support.'
  }
]

const esSecurityItems = [
  {
    key: 'pay-password',
    question: '¿Por qué conviene establecer una contraseña de pago?',
    answer: 'La contraseña de pago añade una segunda verificación para las operaciones con fondos. Ayuda a proteger retiros y otras acciones sensibles incluso si tu contraseña de acceso se ve comprometida.'
  },
  {
    key: 'forgot-password',
    question: '¿Qué hago si olvido una contraseña?',
    answer: 'Recupérala primero con el teléfono o el correo vinculado. Después cambia la contraseña y revisa que tu teléfono, correo y datos de identidad sigan siendo tuyos.'
  },
  {
    key: 'bind-phone-email',
    question: '¿Para qué vincular teléfono y correo?',
    answer: 'Sirven para verificar el inicio de sesión, recuperar la contraseña y recibir avisos importantes de la cuenta. Mantén al menos un contacto de uso frecuente disponible.'
  },
  {
    key: 'real-name',
    question: '¿La verificación de identidad mejora la seguridad?',
    answer: 'Sí. Ayuda a confirmar la titularidad de la cuenta y facilita los controles de retiro, la revisión de riesgo y la recuperación de la cuenta.'
  },
  {
    key: 'info-protection',
    question: '¿Cómo se protege mi información personal?',
    answer: 'Los datos sensibles de la cuenta, los contactos y la identidad se protegen con las medidas de seguridad necesarias. No ingreses información personal en páginas no oficiales ni envíes códigos, fotos de documentos o capturas de cuenta a desconocidos.'
  },
  {
    key: 'scam',
    question: '¿Cómo identificar mensajes falsos de soporte?',
    answer: 'El soporte nunca pedirá tu contraseña de acceso, tu contraseña de pago, códigos SMS ni transferencias a cuentas privadas. Detente ante enlaces, códigos QR o pagos sospechosos y verifica con el soporte oficial.'
  },
  {
    key: 'device',
    question: '¿Qué hago si detecto un inicio de sesión anómalo?',
    answer: 'Cambia de inmediato tu contraseña de acceso y la de pago, revisa si tu teléfono o correo fueron modificados y contacta al soporte oficial.'
  }
]

export const faqSecurityMessages = {
  'zh-CN': zhSecurityItems,
  'en-US': enSecurityItems,
  'es-MX': esSecurityItems
}

export const faqPageMessages = {
  'zh-CN': {
    title: '\u5e38\u89c1\u95ee\u9898',
    subtitle: '\u4e86\u89e3\u5e73\u53f0\u3001\u5b89\u5168\u3001\u8d26\u6237\u3001\u652f\u4ed8\u548c\u73a9\u6cd5\u8bf4\u660e',
    items: zhItems
  },
  'en-US': {
    title: 'Common Questions',
    subtitle: 'Learn about the platform, safety, account, payments, and gameplay.',
    items: enItems
  },
  'es-MX': {
    title: 'Preguntas frecuentes',
    subtitle: 'Conoce la plataforma, seguridad, cuenta, pagos y formas de jugar.',
    items: esItems
  }
}

export function getFaqPageContent(locale, siteName) {
  const content = faqPageMessages[locale] || faqPageMessages['zh-CN']
  return {
    ...content,
    items: content.items.map((item, index) => ({
      key: `faq-${index}`,
      question: formatSiteText(item.question, siteName),
      answer: formatSiteText(item.answer, siteName),
      answerHtml: formatAnswerHtml(item.answer, siteName)
    }))
  }
}

export function getFaqSecurityContent(locale, siteName) {
  const items = faqSecurityMessages[locale] || faqSecurityMessages['zh-CN']
  return items.map(item => ({
    key: `security-${item.key}`,
    question: formatSiteText(item.question, siteName),
    answer: formatSiteText(item.answer, siteName),
    answerHtml: formatAnswerHtml(item.answer, siteName)
  }))
}

function formatSiteText(text, siteName) {
  const name = String(siteName || '')
  return replaceBrandName(String(text || '').replace(/\{siteName\}/g, name), name)
}

function formatAnswerHtml(answer, siteName) {
  const text = formatSiteText(answer, siteName)
  if (!text) return ''

  if (/<[a-z][\s\S]*>/i.test(text)) {
    return sanitizeFaqHtml(text)
  }

  return escapeHtml(text).replace(/\n/g, '<br>')
}

function sanitizeFaqHtml(html) {
  return String(html || '')
    .replace(/<\/?(?!span\b|b\b|br\b|li\b)[a-z][^>]*>/gi, '')
    .replace(/<span[^>]*>/gi, '<span>')
    .replace(/<b[^>]*>/gi, '<b>')
    .replace(/<li[^>]*>/gi, '<li>')
    .replace(/<br[^>]*>/gi, '<br>')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
