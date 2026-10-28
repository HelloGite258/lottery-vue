export const homeMock = {
  user: {
    balance: '$1,245.50'
  },
  heroBanners: [
  ],
  gameModes: [
    {
      id: 'position-dan',
      title: 'Acierto',
      desc: 'Números por posición',
      icon: '/static/gameMode/gameMode5.webp',
      tone: 'blue'
    },
    {
      id: 'extend',
      title: '3D',
      desc: '3 formas de jugar',
      icon: '/static/gameMode/gameMode2.webp',
      tone: 'blue'
    },
    {
      id: 'tris',
      title: 'TRIS',
      desc: '5 modalidades',
      icon: '/static/gameMode/gameMode1.webp',
      tone: 'green'
    },
    {
      id: 'packs',
      title: 'Packs',
      desc: 'Aumenta posibilidades',
      icon: '/static/gameMode/gameMode3.webp',
      tone: 'purple'
    },
    {
      id: 'gran-lock',
      title: 'Gran & Lock',
      desc: 'Todas las combinaciones',
      icon: '/static/gameMode/gameMode4.webp',
      tone: 'gold'
    }
  ],
  nextDraw: {
    label: 'PROXIMO SORTEO',
    name: 'TRIS Clasico',
    issueNo: '2024052307',
    nextDrawTime: Date.now() + 300000, // 当前时间 + 1分钟
    drawStatus: 0 // 0待开奖 1已封盘 2开奖中
  },
  jackpot: {
    title: 'JACKPOT TRIS',
    amount: '$200,000',
    subtitle: 'con Multiplicador',
    buttonText: 'COMO FUNCIONA'
  },
  previousResult: {
    title: 'RESULTADO ANTERIOR',
    name: 'TRIS de las Siete',
    time: '19:00 - 23 May 2024',
    numbers: ['3', '0', '5', '6', '0'],
    mpResult: false
  },
  todayDraws: [
    { name: 'TRIS Mediodia', time: '13:00', status: 3 },
    { name: 'TRIS de las Tres', time: '15:00', status: 3 },
    { name: 'TRIS Extra', time: '17:00', status: 0 },
    { name: 'TRIS de las Siete', time: '19:00', status: 0 },
    { name: 'TRIS Clasico', time: '21:15', status: 0 }
  ],
  liveBets: [
    { id: 1, userName: 'Carlos87', numbers: ['3', '0', '5', '6', '0'], amount: '$120', mpResult: true },
    { id: 2, userName: 'MariaLopez', numbers: ['1', '8', '2', '4', '9'], amount: '$80', mpResult: false },
    { id: 3, userName: 'JoseMX', numbers: ['7', '7', '0', '1', '3'], amount: '$250', mpResult: true },
    { id: 4, userName: 'AnaSofia', numbers: ['9', '4', '6', '2', '8'], amount: '$50', mpResult: false },
    { id: 5, userName: 'LuisBet', numbers: ['2', '5', '8', '1', '6'], amount: '$160', mpResult: true }
  ],
  features: [
    { title: 'Pagos Rapidos', icon: 'CARD' },
    { title: 'Atencion 24/7', icon: 'HELP' },
    { title: 'Seguro y Confiable', icon: 'SAFE' },
    { title: 'Mejores Premios', icon: 'CUP' }
  ],
  howToPlay: [
    {
      step: '1',
      title: 'Elige tu modalidad',
      desc: 'Selecciona la forma de juego que mas te guste.'
    },
    {
      step: '2',
      title: 'Elige tus numeros',
      desc: 'Selecciona tus numeros o deja que el sistema elija por ti.'
    },
    {
      step: '$',
      title: 'Haz tu apuesta',
      desc: 'Define el monto y activa Multiplicador si deseas.'
    },
    {
      step: 'WIN',
      title: 'Gana',
      desc: 'Si aciertas los numeros y la bola verde, ganas aun mas.'
    }
  ],
  promotions: [
    {
      id: 1,
      label: 'BONO DE BIENVENIDA',
      title: '100%',
      desc: 'Hasta $1,000',
      buttonText: 'OBTENER BONO'
    }
  ],
  news: [
    {
      id: 1,
      title: 'Nuevo sorteo TRIS Extra',
      desc: 'Ahora mas oportunidades de ganar!',
      date: '17 Mayo 2024',
      tag: 'Nuevo'
    },
    {
      id: 2,
      title: 'Gran sorteo especial',
      desc: 'Este sabado con bolsa acumulada.',
      date: '15 Mayo 2024'
    },
    {
      id: 3,
      title: 'Multiplicador 200.000x',
      desc: 'Juega TRIS con multiplicador y gana mas.',
      date: '10 Mayo 2024'
    }
  ],
  paymentMethods: ['VISA', 'Mastercard', 'SPEI', 'OXXO', 'PayPal', 'Skrill'],
  navItems: [
    {
      key: 'home',
      label: 'Inicio',
      labelKey: 'nav.home',
      iconPath: '/static/tabbar/home.svg',
      activeIconPath: '/static/tabbar/home-active.svg'
    },
    {
      key: 'agent',
      label: 'Agente',
      labelKey: 'nav.agent',
      iconPath: '/static/tabbar/results.svg',
      activeIconPath: '/static/tabbar/results-active.svg'
    },
    {
      key: 'recharge',
      label: 'Recargar',
      labelKey: 'nav.recharge',
      iconPath: '/static/beijn/dailitubiao.png',
      activeIconPath: '/static/beijn/dailitubiao.png',
      featured: true
    },
    {
      key: 'promotions',
      label: 'Promociones',
      labelKey: 'nav.promotions',
      iconPath: '/static/tabbar/promos.svg',
      activeIconPath: '/static/tabbar/promos-active.svg'
    },
    {
      key: 'account',
      label: 'Mi Cuenta',
      labelKey: 'nav.account',
      iconPath: '/static/tabbar/account.svg',
      activeIconPath: '/static/tabbar/account-active.svg'
    }
  ]
}
