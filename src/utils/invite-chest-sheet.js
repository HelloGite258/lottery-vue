/**
 * 邀请宝箱「就地底部弹出」通道。
 *
 * 背景：邀请宝箱原本是独立路由页（/activity/invite-chest），左上角是「<」返回箭头，
 * 抽屉推广位 / 活动切换器 / 活动列表 / 首页横幅点进去都会跳走一页。
 * 现在统一改成壳层（views/Main.vue）挂一个 invite-chest-sheet 宿主：
 * 入口只发事件，当前页面上直接滑出宝箱面板（左上角是「✕」关闭），页面栈不动。
 * 路由页版本已整体删除，旧链接 /activity/invite-chest 一律回首页。
 */
export const APP_INVITE_CHEST_SHEET_EVENT = 'app-invite-chest-sheet-open'

let inviteChestSheetHostCount = 0

export function registerInviteChestSheetHost() {
	inviteChestSheetHostCount += 1
}

export function unregisterInviteChestSheetHost() {
	inviteChestSheetHostCount = Math.max(0, inviteChestSheetHostCount - 1)
}

export function isInviteChestSheetReady() {
	return inviteChestSheetHostCount > 0
}

/**
 * 打开邀请宝箱弹层。
 * @param {{ title?: string }} payload 活动标题（后台下发的活动名），不传用组件默认文案
 * @returns {boolean} true = 已交给弹层宿主；false = 当前没有宿主（壳层未挂载）
 */
export function openInviteChestSheet(payload = {}) {
	if (!inviteChestSheetHostCount) return false
	if (typeof uni === 'undefined' || typeof uni.$emit !== 'function') return false
	uni.$emit(APP_INVITE_CHEST_SHEET_EVENT, payload || {})
	return true
}
