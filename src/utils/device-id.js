const DEVICE_ID_KEY = 'appDeviceId'

function randomHex(length) {
	let text = ''
	const chars = '0123456789abcdef'

	try {
		const cryptoObj = typeof crypto !== 'undefined' ? crypto : null
		if (cryptoObj && cryptoObj.getRandomValues) {
			const bytes = new Uint8Array(Math.ceil(length / 2))
			cryptoObj.getRandomValues(bytes)
			for (let i = 0; i < bytes.length; i++) {
				text += bytes[i].toString(16).padStart(2, '0')
			}
			return text.slice(0, length)
		}
	} catch (e) {}

	for (let i = 0; i < length; i++) {
		text += chars[Math.floor(Math.random() * chars.length)]
	}
	return text
}

function createDeviceId() {
	const ts = Date.now().toString(36)
	return `h5_${ts}_${randomHex(24)}`
}

export function getDeviceId() {
	let deviceId = ''
	try {
		deviceId = uni.getStorageSync(DEVICE_ID_KEY) || ''
	} catch (e) {}

	if (deviceId) return deviceId

	deviceId = createDeviceId()
	try {
		uni.setStorageSync(DEVICE_ID_KEY, deviceId)
	} catch (e) {}
	return deviceId
}

