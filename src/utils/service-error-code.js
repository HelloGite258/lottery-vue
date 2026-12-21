import { t } from '@/i18n/index.js'

export const SERVICE_ERROR_CODE_MAP = {
	'401': 'ERROR4012',
	'500': 'ERROR500',
	'999': 'ERROR999',
	'1001': 'ERROR1001',
	'1002': 'ERROR1002',
	'1003': 'ERROR1003',
	'1004': 'ERROR1004',
	'1005': 'ERROR1005',
	'1006': 'ERROR1006',
	'1007': 'ERROR1007',
	'1008': 'ERROR1008',
	'1009': 'ERROR1009',
	'1010': 'ERROR1010',
	'1011': 'ERROR1011',
	'1012': 'ERROR1012',
	'1013': 'ERROR1013',
	'1014': 'ERROR1014',
	'1015': 'ERROR1015',
	'1016': 'ERROR1016',
	'1017': 'ERROR1017',
	'1018': 'ERROR1018',
	'1019': 'ERROR1019',
	'1020': 'ERROR1020',
	'1021': 'ERROR1021',
	'1022': 'ERROR1022',
	'1023': 'ERROR1023',
	'1024': 'ERROR1024',
	'1025': 'ERROR1025',
	'1026': 'ERROR1026',
	'1027': 'ERROR1027',
	'1028': 'ERROR1028',
	'1029': 'ERROR1029',
	'1030': 'ERROR1030',
	'1031': 'ERROR1031',
	'1032': 'ERROR1032',
	'1033': 'ERROR1033',
	'1034': 'ERROR1034',
	'1035': 'ERROR1035',
	'1036': 'ERROR1036',
	'1037': 'ERROR1037',
	'1038': 'ERROR1038',
	'1039': 'ERROR1039',
	'1040': 'ERROR1040',
	'1041': 'ERROR1041',
	'1042': 'ERROR1042',
	'1043': 'ERROR1043',
	'1044': 'ERROR1044',
	'1045': 'ERROR1045',
	'1046': 'ERROR1046',
	'1047': 'ERROR1047',
	'1048': 'ERROR1048',
	'1049': 'ERROR1049',
	'1050': 'ERROR1050',
	'1051': 'ERROR1051',
	'1052': 'ERROR1052',
	'1053': 'ERROR1053',
	'1054': 'ERROR1054',
	'1055': 'ERROR1055',
	'1056': 'ERROR1056',
	'1057': 'ERROR1057',
	'1058': 'ERROR1058',
	'1059': 'ERROR1059',
	'1060': 'ERROR1060',
	'1061': 'ERROR1061',
	'1062': 'ERROR1062',
	'1063': 'ERROR1063',
	'1064': 'ERROR1064',
	'1065': 'ERROR1065',
	'1066': 'ERROR1066',
	'1067': 'ERROR1067',
	'1068': 'ERROR1068',
	'1069': 'ERROR1069',
	'1070': 'ERROR1070',
	'1071': 'ERROR1071',
	'1072': 'ERROR1072',
	'1073': 'ERROR1073',
	'1074': 'ERROR1074',
	'1075': 'ERROR1075',
	'1076': 'ERROR1076',
	'1077': 'ERROR1077',
	'1078': 'ERROR1078',
	'1079': 'ERROR1079',
	'1080': 'ERROR1080',
	'1081': 'ERROR1081',
	'1082': 'ERROR1082',
	'1083': 'ERROR1083',
	'1084': 'ERROR1084',
	'1085': 'ERROR1085',
	'1086': 'ERROR1086',
	'1087': 'ERROR1087',
	'1088': 'ERROR1088',
	'1089': 'ERROR1089',
	'1090': 'ERROR1090',
	'1091': 'ERROR1091',
	'1092': 'ERROR1092',
	'1093': 'ERROR1093',
	'1094': 'ERROR1094',
	'1095': 'ERROR1095',
	'1096': 'ERROR1096',
	'1097': 'ERROR1097',
	'1098': 'ERROR1098',
	'1099': 'ERROR1099',
	'1101': 'ERROR1101',
	'1102': 'ERROR1102',
	'1103': 'ERROR1103',
	'1104': 'ERROR1104',
	'1105': 'ERROR1105',
	'1106': 'ERROR1106',
	'1107': 'ERROR1107',
	'1108': 'ERROR1108',
	'1109': 'ERROR1109',
	'1110': 'ERROR1110',
	'1111': 'ERROR1111',
	'1112': 'ERROR1112',
	'1113': 'ERROR1113',
	'1114': 'ERROR1114',
	'1115': 'ERROR1115',
	'1116': 'ERROR1116',
	'1117': 'ERROR1117',
	'1118': 'ERROR1118',
	'1119': 'ERROR1119',
	'1122': 'ERROR1122',
	'1123': 'ERROR1123',
	'1124': 'ERROR1124',
	'1125': 'ERROR1125',
	'1126': 'ERROR1126',
	'1127': 'ERROR1127',
	'1128': 'ERROR1128',
	'2001': 'ERROR2001',
	'2002': 'ERROR2002',
	'2003': 'ERROR2003',
	'2004': 'ERROR2004',
	'2005': 'ERROR2005',
	'2006': 'ERROR2006',
	'2007': 'ERROR2007',
	'2008': 'ERROR2008',
	'2009': 'ERROR2009',
	'2010': 'ERROR2010',
	'2011': 'ERROR2011',
	'2012': 'ERROR2012',
	'2013': 'ERROR2013',
	'2014': 'ERROR2014',
	'2015': 'ERROR2015',
	'2016': 'ERROR2016',
	'2017': 'ERROR2017',
	'2018': 'ERROR2018',
	'2019': 'ERROR2019',
	'2020': 'ERROR2020',
	'2021': 'ERROR2021',
	'2022': 'ERROR2022',
	'2023': 'ERROR2023',
	'2024': 'ERROR2024',
	'2025': 'ERROR2025',
	'2026': 'ERROR2026',
	'2027': 'ERROR2027',
	'429': 'ERROR429',
	'4011': 'ERROR4011',
	'4012': 'ERROR4012',
	'4013': 'ERROR4013',
	'4014': 'ERROR4014'
}

export function getServiceErrorKey(code) {
	if (code === undefined || code === null || code === '') return ''
	return SERVICE_ERROR_CODE_MAP[String(code)] || ''
}

/**
 * AuthenticationInterceptor.userOperate 的三种 NoLoginException 都走 ProResult 401，
 * 只能靠 message 区分：Not Login! / Login invalid! / Login time expires!
 * ServiceErrorCode 里的 4012 原文是 Login expires!，和拦截器的 Login time expires! 不是同一句。
 */
export function classifyAuthFailure(code, message) {
	const normalizedCode = String(code == null ? '' : code)
	const normalizedMessage = String(message || '').trim().toLowerCase()
	const isAuthCode = normalizedCode === '401' || normalizedCode === '4011' || normalizedCode === '4012' || normalizedCode === '4013'
	if (!isAuthCode) return ''
	if (normalizedCode === '401' && normalizedMessage === 'account is locked!') return 'locked'
	if (normalizedMessage === 'not login!' || normalizedCode === '4011') return 'guest'
	if (
		normalizedMessage === 'login invalid!'
		|| normalizedMessage === 'login time expires!'
		|| normalizedMessage === 'login expires!'
		|| normalizedCode === '4012'
	) return 'expired'
	if (normalizedMessage === 'user login info error!' || normalizedCode === '4013') return 'invalid'
	if (normalizedCode === '401') return 'expired'
	return ''
}

export function getServiceErrorKeyByResponse(code, fallbackMessage) {
	const kind = classifyAuthFailure(code, fallbackMessage)
	if (kind === 'locked') return 'ERROR401_LOCKED'
	if (kind === 'guest') return 'ERROR4011'
	if (kind === 'expired') return 'ERROR4012'
	if (kind === 'invalid') return 'ERROR4013'
	return getServiceErrorKey(code)
}

function normalizeErrorMessageValue(value) {
	return String(value == null ? '' : value).trim()
}

function interpolateMessage(template, params = {}) {
	return String(template || '').replace(/\{(\w+)\}/g, (match, key) => {
		return params[key] === undefined || params[key] === null ? '' : String(params[key])
	})
}

export function getServiceErrorMessage(code, fallbackMessage) {
	const errorKey = getServiceErrorKeyByResponse(code, fallbackMessage)
	if (errorKey) {
		const i18nKey = `serviceError.${errorKey}`
		const message = t(i18nKey)
		if (message && message !== i18nKey) {
			if (String(code) === '2026') {
				return interpolateMessage(message, {
					number: normalizeErrorMessageValue(fallbackMessage)
				})
			}
			return message
		}
	}
	return fallbackMessage || t('serviceError.UNKNOWN')
}
