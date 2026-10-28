import { replaceBrandName } from '@/utils/site-brand.js'
const esItems = [
  { question: '\u00bfQui\u00e9n es {siteName}?', answer: 'TuLotero es una empresa multinacional dedicada a la venta de loterías mediante plataformas electrónicas y digitales en todo el mundo. Somos un Comercializador Autorizado de Lotería Nacional (Lotería Numérica, Deportiva y Cachitos) así como de Sorteos Tec. Gracias a TuLotero, tendrás la suerte siempre al alcance de tu mano.' },
  { question: '\u00bfEs seguro {siteName}?', answer: 'Efectivamente, TuLotero es una aplicación completamente SEGURA, utilizada por millones de usuarios en México y en el mundo. Hemos tenido la fortuna de contar con usuarios que han ganado premios mayores y menores. Puede estar tranquilo, ya que toda tu información está encriptada y cumple con la Ley de Protección de Datos de Carácter Personal y su normativa vigente. ¡Aunque extravíes tu celular, tus boletos estarán asociados a tu cuenta de registro sin problema!' },
  { question: '\u00bf{siteName} solicita validar informaci\u00f3n?', answer: 'Sí, TuLotero realiza algunos procesos de validación por seguridad de los usuarios y tarjetahabientes.\n' +
        '\n' +
        'Cambio de Número Celular Registrado\n' +
        'Cambio de Correo Registrado\n' +
        'Verificar Titularidad de Tarjeta o Movimiento Bancario\n' +
        'Verificación de Retiradas' },
  { question: '\u00bfJugar en {siteName} tiene costos adicionales?', answer: 'No, los precios de los juegos, concursos y sorteos son idénticos a los que se ofrecen en cualquier punto de venta de Lotería Nacional y Sorteos Tec. No hay comisiones ni cargos adicionales por realizar compras o abonar saldo en la aplicación. Simplemente, disfruta de la comodidad de hacerlo desde tu dispositivo digital preferido.' },
  { question: '\u00bfC\u00f3mo instalar la aplicaci\u00f3n?', answer: 'Puedes obtener TuLotero desde las tiendas de aplicaciones de tu dispositivo: en App Store para iOS, en Play Store para Android, en AppGallery para Huawei, y también puedes acceder a través de tu navegador en el siguiente enlace seguro: https://web.tulotero.mx/.\n' +
        '\n' +
        'Recuerda activar las notificaciones de compra y premios para estar al tanto de tus resultados.\n' +
        '\n' +
        'Es fundamental que tengas acceso a datos móviles y/oa una red WiFi para utilizar la aplicación.' },
  { question: '\u00bfPuedo realizar ajustes a mi informaci\u00f3n personal?', answer: 'Sí, puedes administrar tu información dentro de tu Cuenta, en la sección de Editar Perfil. Ten en cuenta que ciertos datos, como el número de teléfono y el correo electrónico, requieren una confirmación para asegurar que el titular está realizando los cambios.' },
  { question: '\u00bfEs obligatorio verificar mi n\u00famero de celular y correo?', answer: 'Es fundamental que verifiques tu número de teléfono móvil para poder jugar. Debes realizar este proceso mediante un SMS o, si no recibes el mensaje, a través de WhatsApp o puedes escribirnos a info@tulotero.mx y realizaremos una llamada.\n' +
        '\n' +
        'En cuanto a tu correo electrónico, es igualmente importante que lo confirmes, ya que esto asegura que recibirás las confirmaciones de tus compras, premios y recargas de saldo.' },
  { question: '\u00bfQu\u00e9 pasa si olvido mi contrase\u00f1a?', answer: 'Puedes restablecerla en la opción "Recordar contraseña" en la página de inicio de sesión. Solo necesitas ingresar el correo electrónico o el número de teléfono registrado y seguir las instrucciones.\n' +
        '\n' +
        'Si no logras completar el proceso de recuperación, te recomendamos contactar a TuLotero para recibir ayuda.' },
  { question: '\u00bfPuedo tener m\u00e1s de una cuenta a la vez?', answer: 'No, solo debes tener una cuenta a tu nombre y es importante que registres tu información veraz y precisa, ya que esto evitará inconvenientes al momento de reclamar un premio mayor.' },
  { question: '\u00bfQu\u00e9 ocurre si pierdo el m\u00f3vil o borro la aplicaci\u00f3n?', answer: 'TuLotero ofrece la ventaja de que, si cambias de dispositivo o decides desinstalar la aplicación, todos tus boletos se guardan en nuestros servidores, vinculados a tu cuenta de correo electrónico registrado. Podrás acceder a tu cuenta desde cualquier dispositivo digital utilizando tu correo y contraseña.\n' +
        '\n' +
        '¡Tus boletos estarán disponibles!' },
  { question: '\u00bfC\u00f3mo saber si gan\u00e9?', answer: 'Con la tecnología de TuLotero, tras cada sorteo recibirás una notificación push en tu teléfono móvil y un correo electrónico, informándote si eres ganador y el monto de tu premio.\n' +
        '\n' +
        'También podrás ver el boleto premiado en la sección de “Mis boletos” y consultar el historial y los premios asociados en cada uno de ellos.' },
  { question: 'Ya gan\u00e9, \u00bfY ahora qu\u00e9 sigue?', answer: '<span >Existen premios menores a $9,999.99, los cuales se ingresan como saldo en tu cuenta en Tulotero, y podrás retirarlo a la <b>cuenta clabe bancaria de tu preferencia y sin costo alguno.</b><br><br>Los premios mayores a $9,999.99 por normativa requieren que acudas a cualquiera de las siguientes sucursales bancarias: Santander, Scotiabank, BBVA o a las Oficinas Centrales.<br><br><br><b>Notas Importantes:<br><li>Debes revisar que tu nombre sea tal cual como tu identificación oficial.</li></b><li><b>Es importante que tu número y/o correo registrado dentro de la aplicación esté actualizado, ya que un ejecutivo te contactará para indicar el proceso y documentales que debes entregar.</b></li><li>La vigencia de cobro de los Sorteos de Lotería Nacional es de 60 días naturales a la celebración del sorteo.</li><li>La vigencia de cobro de Sorteos Tec es de 20 días naturales a la celebración del sorteo.</li><li>Todos los trámites son gratuitos y los horarios de atención de los bancos son de 9 a 12 h de lunes a viernes.</li><li>En Oficinas Centrales el horario de atención es de 09:00 a 13:30 h.</li></span>' },
  { question: '\u00bfPuedo retirar mi saldo?', answer: '<span>Sí, podrás retirar el saldo que obtuviste de tus premios. Para poder realizarlo solo debes ir a la sección de "Saldo" y "Retirar" e ingresar la clabe interbancaria de tu cuenta de preferencia, que consta de 18 dígitos.<br><b>El saldo proveniente de recargas o códigos promocionales no es posible retirarlo. Sin embargo, puedes comunicarte para revisar tu caso y brindarte una solución.</b></span>' },
  { question: '\u00bfSon seguros los pagos?', answer: 'Todos los pagos se realizan a través de una plataforma segura bancaria, similar a las que usa Uber, Amazon y Apple. Esto garantiza que todos los datos estén cifrados y cuenten con los controles de seguridad necesarios para proteger tu información personal. Además, disponemos de certificados de seguridad PCI y SSL.' },
  { question: '\u00bfC\u00f3mo abonar o cargar saldo?', answer: '<span>Deposita solo dentro de la página de recarga de {siteName}. No transfieras a cuentas bancarias que aparezcan en preguntas frecuentes, chats o mensajes.</span>' },
  { question: '\u00bfAceptan todas las tarjetas bancarias?', answer: 'TuLotero acepta tarjetas de débito y crédito, con excepción de American Express, Vales de Despensa y NU México, este último en su calidad de banco emisor rechaza transacciones hacia TuLotero.' },
  { question: '\u00bfC\u00f3mo mandar mi comprobante?', answer: '<span ><li>Para el caso de <b>ingresos con tarjeta de débito/crédito</b> no es necesario porque el movimiento se realiza en línea.</li><li>Para el caso de los <b>abonos vía SPEI</b> no es necesario mandar el comprobante, salvo en aquellos casos donde se requiere hacer algún tipo de aclaración.</li><li>Para el caso de <b>Transferencia Tradicional</b>, solo es necesario la primera vez o cuando no pusiste en el concepto el correo o aún no se te ha abonado a tu cuenta. Debes seguir los siguientes pasos:<br>Abrir la app → Saldo → Cargar → Transferencia → Tradicional → Añadir Comprobante → +<br><br>Se activarán 3 medios: Cámara, Galería y/o Examinar archivo para que busques tu comprobante y lo adjuntes.</li><li>Para el caso de <b>Depósito</b>, siempre es necesario que nos mandes la fotografía del <b>comprobante completo y claro</b> para poder abonar a tu cuenta. Sigue los siguientes pasos:<br>Abrir la app → Saldo → Cargar → Depósito → Añadir Voucher → +<br><br>Se activarán 3 medios: Cámara, Galería y/o Examinar archivo para que busques tu voucher y lo adjuntes.</li><br>*Importante: Las transferencias tradicionales y depósitos se abonan el mismo día, siempre y cuando se mande el comprobante antes de las 20:30 h, si no se abonan al día siguiente.</span>' },
  { question: 'Estoy intentando abonar saldo y me manda error, \u00bfqu\u00e9 puedo hacer?', answer: '<span >Es importante recordar que los errores que surgen al utilizar una aplicación digital provienen del banco emisor. En este caso, TuLotero refleja la respuesta de tu banco.<br><br>Te recomendamos que, si experimentas dos errores consecutivos, elimines la tarjeta y lo intentes nuevamente.<br><br>Por motivos de seguridad, si superas el límite de errores, tu cuenta se bloqueará para realizar abonos solo con tarjeta. <b>Si esto sucede, por favor, contáctanos a través de nuestros canales de atención para brindarte asistencia.</b></span>' },
  { question: '\u00bfTiene vigencia mi saldo dentro de mi cuenta en {siteName}?', answer: 'No. El dinero permanecerá en tu saldo de la aplicación hasta que decidas usarlo.' },
  { question: '\u00bfC\u00f3mo jugar?', answer: '<span ><li>Primero debes descargar la app en tu tienda de aplicaciones o ingresar a la página https://web.tulotero.mx/.</li><li>Ubica el botón de Registrarse y llena los campos solicitados.</li><li>Verifica tu número de celular.</li><li>Carga saldo a través de los mecanismos que mejor se acoplen a tus necesidades.</li><li>Elige el sorteo de tu interés.</li><li>Eligir fecha del sorteo de interés.</li><li>Selecciona Automático en caso de que quieres que los números sean sorpresa o Manual en caso de que quieras elegirlo.</li><li>Elegir tus números o jugadas y/o combinaciones.</li><li>Dar en OK y Jugar</li><li>Listo has generado tu compra</li><li>Si fue exitosa deberás ver el boleto en ese momento o en el apartado de “Mis Boletos”</li><br>Es fundamental que actives las notificaciones para recibir la confirmación de tu compra y los boletos ganadores, así como una copia en tu correo electrónico registrado.<br><br>Cabe destacar que si tu boleto resulta ser el ganador de un premio mayor, se generará una Constancia Digital que te permitirá reclamar tu premio.</span>' },
  { question: '\u00bf{siteName} ofrece tutoriales?', answer: 'Sí, contamos con tutoriales. Para acceder a una serie de videos que explican cómo participar en cada sorteo disponible en nuestra aplicación, dirígete a nuestro canal de YouTube en: https://www.youtube.com/@tuloteromexico.' },
  { question: '\u00bfEs posible visualizar los n\u00fameros aleatorios que seleccione antes de jugar?', answer: 'En la opción "Aleatorio", podrás ver tus números una vez que se haya generado tu boleto, permitiendo que todo dependa del azar. Si prefieres utilizar la opción de selección aleatoria dentro de la modalidad "Manual", localiza la imagen en forma de dados en la esquina inferior derecha y haz clic en ellos. Cada vez que lo hagas, se mostrará una combinación aleatoria hasta que encuentres la que más te guste.' },
  { question: '\u00bfC\u00f3mo puedo consultar el saldo que he abonado y las compras realizadas?', answer: 'Entra a la aplicación, ubica la sección “Saldo”, y con el filtro “Todo”, podrás ver tus movimientos por abono de saldo y los boletos adquiridos. Solo serán visibles los últimos 30 movimientos.' },
  { question: '\u00bfC\u00f3mo puedo verificar los boletos que he adquirido?', answer: 'Entra a la aplicación, ubica la sección “Mis Boletos”, y con el filtro “Todos”, podrás ver cada boleto comprado dentro de la aplicación. El filtro lo podrás ubicar en la parte superior de tu pantalla y es movible, puedes filtrar por sorteo si así lo deseas.' },
  { question: '\u00bfC\u00f3mo suscribirse a un boleto?', answer: 'TuLotero permite suscribirte a un boleto, para que puedas reservar los mismos números de tus sorteos favoritos o en forma aleatoria, según tu elección, siempre y cuando tengas saldo dentro de tu cuenta en TuLotero.\n' +
        '\n' +
        'Una vez que ingresas tu jugada solo debes dar activar en “Suscribirse a este boleto”, para mejorar tu experiencia te pedirá que indiques los días y/o el monto de bolsa, en caso de aplicar. Recuerda que esto solo puede ser activado por el usuario.\n' +
        '\n' +
        'También puedes realizar esta acción desde la sección “Mis Boletos”, pulsar sobre el boleto de tu interés y hacer clic en el icono “Suscribirse” con forma de corazón, te pedirá que definas los criterios.' },
  { question: '\u00bfC\u00f3mo quitar la suscripci\u00f3n de un boleto?', answer: '<span ><li>Debes acceder a la sección “Mis Boletos”, seleccionar el boleto del sorteo que deseas y dar clic en “Suscrito” (icono verde con forma de corazón), dar aceptar a las ventanas y el corazón debe estar en gris para confirmar que ha sido cancelado.</li><li>En caso de que no cuentes con saldo, todas tus suscripciones se cancelarán de forma automática.</li></span>' },
  { question: '\u00bfPuedo ver los resultados de los diferentes sorteos en {siteName}?', answer: 'Sí, en TuLotero puedes acceder a los resultados. Solo debes ingresar a la aplicación, buscar la sección de Resultados y encontrarás los más recientes en la parte superior. Si has participado en algún sorteo, recibirás una notificación con el resultado de tu jugada, donde los aciertos estarán destacados en rojo y se indicará el monto del premio si corresponde.' },
  { question: '\u00bfC\u00f3mo funciona y d\u00f3nde puedo encontrar el c\u00f3digo embajador?', answer: 'El código embajador es un código promocional que otorga beneficios a ti y a tus contactos, al compartirlo con un contacto y este se registra por primera vez y válida su celular, recibirá $15 y tú como embajador se te abonarán $15 en tu saldo como recompensa para usarlos dentro de la aplicación, ya que no son retirables.\n' +
        '\n' +
        'Para ser embajador primero descargar la aplicación TuLotero y registrarte, utilizarla de manera constante y en cualquier momento llegará un código por correo.\n' +
        '\n' +
        'También puedes ir a la sección “Embajador” que aparece en el menú izquierdo de la app, ese código podrás compartirlo con tus amigos y conocidos directamente o mediante las opciones que la app tiene para ti (SMS, e-Mail, WhatsApp, Facebook y Twitter).' },
  { question: 'Datos de contacto', answer: '<span >Recuerda que cualquier duda, inquietud puedes ubicarnos en:<br><br>Llamada al: <b>01(55)-88-98-03-60</b> en los siguientes horarios: de lunes a viernes de 09:00 a 19:00 h, sábados, domingos y días festivos de 10:00 a 15:00 h.<br><li>Opción 1: Dudas en General</li><li>Opción 2: Validaciones y/o Bloqueo de Cuenta</li><li>Opción 3: Atención a Ganadores de Premios Mayores</li><br>Escribir al correo electrónico a <b>info@tulotero.mx los 365 días del año</b>, donde lo más pronto posible buscaremos darte una respuesta.</span>' }
]

const zhItems = [
  { question: '{siteName}是谁？', answer: '{siteName}是一家跨国公司，致力于通过全球电子和数字平台销售彩票。我们是国家彩票（包括数字彩票、体育彩票和彩票券）以及 Sorteos Tec 的授权销售商。借助 {siteName}，好运随时触手可及。' },
  { question: '{siteName}安全吗？', answer: '{siteName} 是一款完全安全的应用程序，在墨西哥和全球拥有数百万用户。许多用户已经通过平台赢得大小奖项。你的信息会被加密处理，并符合个人数据保护相关法规。即使手机丢失，你的彩票也会绑定在注册账户中。' },
  { question: '{siteName}会要求验证信息吗？', answer: '会。为了保护用户和持卡人安全，{siteName} 会在部分场景进行验证。\n\n包括：更换注册手机号、更换注册邮箱、验证银行卡或银行流水归属、以及提现吗验证。' },
  { question: '在 {siteName} 上玩彩票游戏有额外费用吗？', answer: '没有。游戏、竞赛和抽奖价格与国家彩票和 Sorteos Tec 线下销售点一致。通过应用购买彩票或充值余额不会收取额外佣金或费用。' },
  { question: '如何安装应用？', answer: '你可以从设备应用商店下载 {siteName}：iOS 可在 App Store 下载，Android 可在 Play Store 下载，Huawei 可在 AppGallery 下载，也可以通过安全网页访问：https://web.tulotero.mx/。\n\n建议开启购买和中奖通知，以便及时接收结果。使用应用需要移动数据或 WiFi 网络。' },
  { question: '我可以修改个人信息吗？', answer: '可以。你可以在账户的编辑资料区域管理个人信息。手机号和邮箱等部分信息需要额外确认，以确保由账户本人操作。' },
  { question: '必须验证手机号和邮箱吗？', answer: '验证手机号码是参与游戏的重要步骤。你可以通过短信完成验证，如果没有收到短信，也可以通过 WhatsApp 或联系 info@tulotero.mx 由客服协助。\n\n邮箱同样建议完成确认，这能确保你收到购买、中奖和充值确认。' },
  { question: '如果忘记密码怎么办？', answer: '你可以在登录页选择“找回密码”，输入注册邮箱或手机号并按提示操作。\n\n如果无法完成找回流程，建议联系 {siteName} 获取帮助。' },
  { question: '我可以同时拥有多个账户吗？', answer: '不可以。你只能拥有一个以本人名义注册的账户，并应填写真实准确的信息，以避免领取大奖时出现问题。' },
  { question: '如果手机丢失或删除应用会怎样？', answer: '{siteName} 会将你的彩票保存在服务器中，并与你注册邮箱账户绑定。即使更换设备或删除应用，也可以使用邮箱和密码在其他设备重新登录。\n\n你的彩票仍然可用。' },
  { question: '如何知道自己是否中奖？', answer: '每次开奖后，{siteName} 会通过手机推送和电子邮件通知你是否中奖以及奖金金额。\n\n你也可以在“我的彩票”中查看中奖票据，并查询每张彩票的历史记录和相关奖金。' },
  { question: '我已经中奖了，接下来怎么办？', answer: '<span>低于 $9,999.99 的小额奖金会作为余额进入你的 {siteName} 账户，你可以免费提现到偏好的银行 CLABE 账户。<br><br>超过 $9,999.99 的大奖根据规定需要前往 Santander、Scotiabank、BBVA、中央办公室等指定地点办理。<br><br><b>重要说明：</b><br><li>请确认你的姓名与官方身份证件完全一致。</li><li>请确保应用内注册的手机号和邮箱是最新的，工作人员会联系你说明流程和所需材料。</li><li>国家彩票开奖奖金领取有效期为开奖后 60 个自然日。</li><li>Sorteos Tec 奖金领取有效期为开奖后 20 个自然日。</li><li>所有手续均免费，银行受理时间为周一至周五 9:00 至 12:00。</li><li>中央办公室受理时间为 09:00 至 13:30。</li></span>' },
  { question: '我可以提现吗？', answer: '<span>可以，你可以提现中奖获得的余额。进入“余额”区域，选择“提现”，并填写你偏好的 18 位银行 CLABE 账户。<br><b>充值余额或促销码余额不能提现。如有特殊情况，可以联系客服协助处理。</b></span>' },
  { question: '支付安全吗？', answer: '所有支付都通过安全的银行支付平台完成，类似 Uber、Amazon 和 Apple 使用的支付体系。数据会被加密，并配备必要的安全控制来保护个人信息。平台同时具备 PCI 和 SSL 安全证书。' },
  { question: '如何充值或添加余额？', answer: '<span>请只在 {siteName} 应用内的充值页面完成付款。不要向常见问题、聊天或短信里出现的银行账号转账。<br><br>可选方式以充值页当前展示为准，例如银行卡或 SPEI。支付提交后需要等待到账，请以余额变化为准。</span>' },
  { question: '支持所有银行卡吗？', answer: '{siteName} 支持借记卡和信用卡，但不支持 American Express、餐券卡以及 NU México。NU México 作为发卡银行会拒绝向 {siteName} 的交易。' },
  { question: '如何发送付款凭证？', answer: '<span><li><b>借记卡/信用卡充值：</b>交易在线完成，不需要提交凭证。</li><li><b>SPEI 充值：</b>通常无需提交凭证，除非需要进行异常核查。</li><li><b>传统转账：</b>首次转账、未填写邮箱备注或余额未到账时，需要上传凭证。路径：打开应用 → 余额 → 充值 → 转账 → 传统 → 添加凭证 → +。</li><li><b>门店存款：</b>必须上传完整清晰的存款凭证照片。路径：打开应用 → 余额 → 充值 → 存款 → 添加凭证 → +。</li><br>* 传统转账和门店存款若在 20:30 前提交凭证，通常当天到账，否则次日到账。</span>' },
  { question: '充值时报错，我该怎么办？', answer: '<span>应用充值过程中出现的错误通常来自发卡银行，{siteName} 会显示银行返回的结果。<br><br>如果连续出现两次错误，建议删除银行卡后重新尝试。<br><br><b>出于安全原因，若错误次数超过限制，你的账户可能会被限制银行卡充值。遇到这种情况，请通过客服渠道联系我们。</b></span>' },
  { question: '{siteName}账户内的余额有有效期吗？', answer: '没有。账户余额会保留在应用中，直到你决定使用。' },
  { question: '如何玩？', answer: '<span><li>下载应用或访问 https://web.tulotero.mx/。</li><li>点击注册并填写所需信息。</li><li>验证手机号码。</li><li>通过适合你的方式充值。</li><li>选择感兴趣的开奖。</li><li>选择开奖日期。</li><li>选择自动选号或手动选号。</li><li>选择号码、玩法或组合。</li><li>点击确认并投注。</li><li>购买完成后，可在“我的彩票”中查看票据。</li><br>建议开启通知，以便接收购买确认、中奖彩票提醒和邮件副本。如果彩票中得大奖，系统会生成数字凭证供你兑奖。</span>' },
  { question: '{siteName}提供教程吗？', answer: '提供。你可以前往 YouTube 频道查看各类开奖玩法教程：https://www.youtube.com/@tuloteromexico。' },
  { question: '投注前可以查看随机选择的号码吗？', answer: '在“随机”选项下，彩票生成后可以看到你的号码。如果你在“手动”模式中使用随机选号，可点击右下角骰子图标，每次点击都会生成一组随机组合，直到找到你喜欢的号码。' },
  { question: '如何查询已充值余额和购买记录？', answer: '进入应用的“余额”区域，选择“全部”筛选，即可查看充值记录和已购买彩票记录。系统只显示最近 30 条记录。' },
  { question: '如何查看我购买的彩票？', answer: '进入应用的“我的彩票”区域，选择“全部”筛选，即可查看应用内购买的每张彩票。筛选入口位于屏幕上方，也可以按开奖类型筛选。' },
  { question: '如何订阅一张彩票？', answer: '你可以订阅彩票，以便保留喜爱的号码或随机号码。订阅需要账户内有余额。\n\n输入玩法后，开启“订阅这张彩票”，并按要求设置日期或奖金池条件。你也可以在“我的彩票”中选择目标彩票，点击心形订阅图标并设置条件。' },
  { question: '如何取消一张彩票的订阅？', answer: '<span><li>进入“我的彩票”，选择想取消订阅的彩票，点击绿色心形“已订阅”图标并确认。心形变为灰色即表示取消成功。</li><li>如果账户余额不足，所有订阅会自动取消。</li></span>' },
  { question: '可以在 {siteName} 查看不同开奖的结果吗？', answer: '可以。进入应用后，打开“开奖结果”区域即可查看最新结果。如果你参与过某个开奖，也会收到包含结果的通知，中奖号码会突出显示，并显示对应奖金金额。' },
  { question: '大使代码如何使用？在哪里可以找到？', answer: '大使代码是一种促销码。你将代码分享给联系人，对方首次注册并验证手机号后，会获得 $15 奖励，你也会获得 $15 余额奖励。该奖励可在应用内使用，但不能提现。\n\n你需要先下载并注册 {siteName}，持续使用后可能通过邮件收到大使代码。也可以在应用左侧菜单的“大使”区域查看并分享代码。' },
  { question: '联系方式', answer: '' }
]

const enItems = [
  { question: "Who is {siteName}?", answer: "{siteName} is a multinational company dedicated to selling lotteries through electronic and digital platforms worldwide. We are an authorized retailer for National Lottery products, including number lotteries, sports lotteries and tickets, as well as Sorteos Tec. With {siteName}, luck is always within reach." },
  { question: "Is {siteName} safe?", answer: "{siteName} is a completely secure app used by millions of users in Mexico and around the world. Many users have won major and minor prizes through the platform. Your information is encrypted and handled in accordance with applicable personal data protection regulations. Even if you lose your phone, your tickets remain linked to your registered account." },
  { question: "Does {siteName} ask to validate information?", answer: "Yes. For user and cardholder security, {siteName} may run validation processes.\n\nThese include changing your registered phone number, changing your registered email, verifying card ownership or a bank movement, and withdrawal verification." },
  { question: "Are there additional costs to play on {siteName}?", answer: "No. Prices for games, contests and draws are the same as those offered at National Lottery and Sorteos Tec retail points. There are no commissions or additional charges for purchases or balance top-ups in the app." },
  { question: "How do I install the app?", answer: "You can get {siteName} from your device app store: App Store for iOS, Play Store for Android, AppGallery for Huawei, or through the secure web link https://web.tulotero.mx/.\n\nRemember to enable purchase and prize notifications so you can stay informed of your results. Mobile data or WiFi access is required to use the app." },
  { question: "Can I update my personal information?", answer: "Yes. You can manage your information inside your account in the Edit Profile section. Some details, such as phone number and email address, require confirmation to make sure the account holder is making the change." },
  { question: "Is it mandatory to verify my phone number and email?", answer: "Verifying your mobile phone number is essential before playing. You can complete this by SMS, or if you do not receive the message, through WhatsApp or by contacting info@tulotero.mx so support can call you.\n\nConfirming your email is also important because it ensures you receive purchase, prize and balance top-up confirmations." },
  { question: "What happens if I forget my password?", answer: "You can reset it using the ?Forgot password? option on the login page. Enter your registered email or phone number and follow the instructions.\n\nIf you cannot complete the recovery process, contact {siteName} for help." },
  { question: "Can I have more than one account at the same time?", answer: "No. You should only have one account in your name, and it is important that your information is accurate to avoid issues when claiming a major prize." },
  { question: "What happens if I lose my phone or delete the app?", answer: "{siteName} stores your tickets on its servers and links them to your registered email account. If you change devices or uninstall the app, you can access your account from any digital device using your email and password.\n\nYour tickets will still be available." },
  { question: "How do I know if I won?", answer: "After each draw, {siteName} sends a push notification to your phone and an email telling you whether you won and the amount of your prize.\n\nYou can also view the winning ticket in ?My Tickets? and check the history and prizes associated with each ticket." },
  { question: "I won. What happens next?", answer: "<span>Prizes under $9,999.99 are credited as balance in your {siteName} account, and you can withdraw them to your preferred bank CLABE account at no cost.<br><br>Prizes over $9,999.99 must be claimed, by regulation, at one of the following bank branches: Santander, Scotiabank, BBVA, or at the central offices.<br><br><b>Important notes:</b><br><li>Make sure your name matches your official ID exactly.</li><li>Keep your registered phone number and email updated, as an agent will contact you with the process and required documents.</li><li>National Lottery prizes are valid for 60 calendar days after the draw.</li><li>Sorteos Tec prizes are valid for 20 calendar days after the draw.</li><li>All procedures are free, and bank service hours are Monday to Friday from 9:00 to 12:00.</li><li>Central office service hours are 09:00 to 13:30.</li></span>" },
  { question: "Can I withdraw my balance?", answer: "<span>Yes. You can withdraw the balance obtained from prizes. Go to ?Balance? and ?Withdraw?, then enter the 18-digit interbank CLABE for your preferred account.<br><b>Balance from top-ups or promotional codes cannot be withdrawn. You may contact support to review your case and find a solution.</b></span>" },
  { question: "Are payments secure?", answer: "All payments are processed through a secure banking platform, similar to those used by Uber, Amazon and Apple. This ensures that data is encrypted and protected by the necessary security controls. We also have PCI and SSL security certificates." },
  { question: "How do I add or top up balance?", answer: "<span>Add balance only on the {siteName} deposit page. Do not transfer money to bank accounts shown in FAQs, chats, or text messages.</span>" },
  { question: "Do you accept all bank cards?", answer: "{siteName} accepts debit and credit cards except American Express, meal voucher cards, and NU M?xico. NU M?xico, as the issuing bank, rejects transactions to {siteName}." },
  { question: "How do I send my payment receipt?", answer: "<span><li><b>Debit or credit card top-ups:</b> no receipt is needed because the movement is processed online.</li><li><b>SPEI top-ups:</b> no receipt is needed unless clarification is required.</li><li><b>Traditional transfer:</b> a receipt is needed the first time, when you did not include your email in the concept, or when the balance has not been credited. Path: app ? Balance ? Top up ? Transfer ? Traditional ? Add receipt ? +.</li><li><b>Store deposits:</b> you must send a complete and clear photo of the receipt. Path: app ? Balance ? Top up ? Deposit ? Add voucher ? +.</li><br>* Traditional transfers and deposits are credited the same day if the receipt is sent before 20:30; otherwise they are credited the next day.</span>" },
  { question: "I am trying to add balance and get an error. What can I do?", answer: "<span>Errors that appear when using a digital application usually come from the issuing bank. {siteName} displays your bank?s response.<br><br>If you get two consecutive errors, delete the card and try again.<br><br><b>For security reasons, if you exceed the error limit, card top-ups may be blocked on your account. If this happens, please contact support for assistance.</b></span>" },
  { question: "Does my {siteName} account balance expire?", answer: "No. Your money will remain in your app balance until you decide to use it." },
  { question: "How do I play?", answer: "<span><li>Download the app from your app store or visit https://web.tulotero.mx/.</li><li>Tap Register and fill in the required fields.</li><li>Verify your mobile number.</li><li>Add balance using the method that suits you best.</li><li>Choose the draw you are interested in.</li><li>Select the draw date.</li><li>Select Automatic if you want surprise numbers, or Manual if you want to choose them.</li><li>Choose your numbers, plays or combinations.</li><li>Tap OK and Play.</li><li>Your purchase is ready.</li><li>If successful, you will see the ticket immediately or in ?My Tickets?.</li><br>Enable notifications to receive purchase confirmation, winning ticket alerts and a copy in your registered email. If your ticket wins a major prize, a digital certificate will be generated so you can claim it.</span>" },
  { question: "Does {siteName} offer tutorials?", answer: "Yes. We have tutorials. To access videos explaining how to participate in each draw available in the app, visit our YouTube channel: https://www.youtube.com/@tuloteromexico." },
  { question: "Can I view the random numbers selected before playing?", answer: "With the ?Random? option, you can view your numbers once the ticket has been generated. If you prefer random selection inside ?Manual? mode, tap the dice icon in the lower-right corner. Each tap shows a random combination until you find one you like." },
  { question: "How can I check my topped-up balance and purchases?", answer: "Open the app, go to ?Balance?, and use the ?All? filter to view balance top-ups and purchased tickets. Only the last 30 movements are visible." },
  { question: "How can I verify the tickets I purchased?", answer: "Open the app, go to ?My Tickets?, and use the ?All? filter to view every ticket purchased in the app. The filter is at the top of the screen and can also be used to filter by draw." },
  { question: "How do I subscribe to a ticket?", answer: "{siteName} lets you subscribe to a ticket so you can reserve the same numbers for your favorite draws, or random numbers if you prefer, as long as your account has balance.\n\nAfter entering your play, activate ?Subscribe to this ticket? and define the days or jackpot amount if applicable. You can also do this from ?My Tickets? by selecting a ticket and tapping the heart-shaped Subscribe icon." },
  { question: "How do I remove a ticket subscription?", answer: "<span><li>Go to ?My Tickets?, select the ticket for the draw you want, tap ?Subscribed? (the green heart icon), and confirm. The heart should turn gray to confirm cancellation.</li><li>If your account has no balance, all subscriptions are canceled automatically.</li></span>" },
  { question: "Can I see results from different draws on {siteName}?", answer: "Yes. In {siteName}, open the Results section to see the latest results. If you participated in a draw, you will receive a notification with your play result, where matches are highlighted and the prize amount is shown if applicable." },
  { question: "How does the ambassador code work and where can I find it?", answer: "The ambassador code is a promotional code that benefits both you and your contacts. When you share it and a contact registers for the first time and validates their phone, they receive $15 and you receive $15 in balance as a reward for use in the app. This reward cannot be withdrawn.\n\nTo become an ambassador, download {siteName}, register, and use it regularly. A code may arrive by email. You can also find it in the Ambassador section in the app?s left menu and share it by SMS, email, WhatsApp, Facebook or Twitter." },
  { question: "Contact information", answer: "" }
]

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
