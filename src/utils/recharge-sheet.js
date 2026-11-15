import { navigateToWithProgress } from '@/utils/route-progress.js'

/**
 * 充值「就地底部弹出」通道。
 *
 * 背景：充值原本是独立整页（/recharge），首页、我的、游戏内点「充值」都要跳走一页。
 * 现在改成在壳层（views/Main.vue）挂一个 recharge-sheet 宿主，入口只发事件，
 * 当前页面上直接滑出充值面板；壳层没挂宿主时（直链、旧入口）退回整页跳转。
 */
export const APP_RECHARGE_SHEET_EVENT = 'app-recharge-sheet-open'

let rechargeSheetHostCount = 0

export function registerRechargeSheetHost() {
	rechargeSheetHostCount += 1
}

export function unregisterRechargeSheetHost() {
	rechargeSheetHostCount = Math.max(0, rechargeSheetHostCount - 1)
}

export function isRechargeSheetReady() {
	return rechargeSheetHostCount > 0
}

/**
 * 只尝试就地弹层，不兜底跳转。
 * @returns {boolean} true = 已交给弹层宿主；false = 当前没有宿主
 */
export function openRechargeSheet(payload = {}) {
	if (!rechargeSheetHostCount) return false
	if (typeof uni === 'undefined' || typeof uni.$emit !== 'function') return false
	uni.$emit(APP_RECHARGE_SHEET_EVENT, payload)
	return true
}

/**
 * 全站统一的充值入口：能就地弹层就弹层，否则跳 /recharge 整页。
 */
export function openRecharge(payload = {}) {
	if (openRechargeSheet(payload)) return true
	navigateToWithProgress({ url: '/recharge' })
	return false
}
