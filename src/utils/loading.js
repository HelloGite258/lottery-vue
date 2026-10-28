const SHOW_EVENT = '__gl_show__'
const HIDE_EVENT = '__gl_hide__'

export function showLoading(title) {
	uni.$emit(SHOW_EVENT, { title: title || '' })
}

export function hideLoading() {
	uni.$emit(HIDE_EVENT)
}

export { SHOW_EVENT, HIDE_EVENT }
