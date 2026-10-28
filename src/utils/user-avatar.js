export const USER_AVATAR_INDEX_KEY = 'userAvatarIndex'
export const USER_AVATAR_COUNT = 32
export const USER_AVATAR_CHANGED_EVENT = 'userAvatarIndexChanged'

function normalizeAvatarIndex(index) {
	const numberIndex = Number(index)
	if (!Number.isInteger(numberIndex)) return 0
	if (numberIndex < 1 || numberIndex > USER_AVATAR_COUNT) return 0
	return numberIndex
}

export function getUserAvatarIndex() {
	try {
		return normalizeAvatarIndex(uni.getStorageSync(USER_AVATAR_INDEX_KEY))
	} catch (error) {
		return 0
	}
}

export function getRandomUserAvatarIndex() {
	return Math.floor(Math.random() * USER_AVATAR_COUNT) + 1
}

export function setUserAvatarIndex(index) {
	const safeIndex = normalizeAvatarIndex(index) || 1
	try {
		uni.setStorageSync(USER_AVATAR_INDEX_KEY, safeIndex)
	} catch (error) {}
	try {
		if (typeof uni !== 'undefined' && typeof uni.$emit === 'function') {
			uni.$emit(USER_AVATAR_CHANGED_EVENT, safeIndex)
		}
	} catch (error) {}
	return safeIndex
}

export function ensureUserAvatarIndex() {
	const storedIndex = getUserAvatarIndex()
	if (storedIndex) return storedIndex
	return setUserAvatarIndex(getRandomUserAvatarIndex())
}

export function getUserAvatarPath(index) {
	const safeIndex = normalizeAvatarIndex(index) || 1
	return `/static/userAvatar/avatar${safeIndex}.webp`
}

export function getUserAvatarSrc(index, version = 0) {
	const path = getUserAvatarPath(index)
	return version ? `${path}?v=${version}` : path
}
