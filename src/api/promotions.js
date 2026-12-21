import { request } from './request.js'
import { t } from '@/i18n/index.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject({ message: result.message || t('serviceError.REQUEST_FAILED'), result })
	}
	if (result && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, 'data')) {
		return result.data
	}
	return result
}

/**
 * 获取活动列表
 * GET /image/gift
 * @returns {Promise<GiftOutDto[]>}
 */
export function getGiftList() {
	return request({
		url: '/image/gift',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 首页热门游戏
 * GET /image/pg2
 * @returns {Promise<Array>}
 */
export function getHomePopularGames() {
	return request({
		url: '/image/pg2',
		method: 'GET',
		silent: true
	}).then(unwrapProResult)
}

/**
 * 获取品牌列表
 * GET /image/blist2
 * 返回 { brandId, brandName, brandImg, brandIcon, gameCategoryList, isMaintain }
 * gameCategoryList: HomeGameViewBrandCategoryDto[] { categoryId, name, icon }
 */
export function getGameBrandList() {
	return request({
		url: '/image/blist2',
		method: 'GET',
		silent: true
	}).then(unwrapProResult)
}

/**
 * 根据品牌获取游戏列表
 * GET /image/ng?playType=
 * 新后端：playType = 品牌名（大小写不敏感，如 pg / PP / jili / WG / askme），必填，缺失报 500。
 * brandId、categoryId 传了也不生效（实测同 playType 下条数与内容完全一致），保留只为兼容旧调用。
 * @param {string} playType 品牌名，取自 blist2 的 brandName
 * @param {number|string} [categoryId] 已失效，后端忽略
 * @returns {Promise<Array>}
 */
export function getBrandGameList(playType, categoryId) {
	const data = { playType: String(playType == null ? '' : playType).trim() }
	if (categoryId != null && categoryId !== '') data.categoryId = categoryId
	return request({
		url: '/image/ng',
		method: 'GET',
		data,
		silent: true
	}).then(unwrapProResult)
}

/**
 * 获取游戏启动链接
 * POST /user/gameUrl
 * @param {object} game
 * @returns {Promise<string>}
 */
export function getGameLaunchUrl(game) {
	return request({
		url: '/user/gameUrl',
		method: 'POST',
		data: game || {},
		loading: true,
		toastError: true
	}).then(unwrapProResult)
}

/**
 * 获取活动详情
 * GET /image/gift/{id}
 * @param {number|string} id
 * @returns {Promise<any>}
 */
export function getGiftDetail(id) {
	return request({
		url: `/image/gift/${id}`,
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 获取玩家 VIP 等级信息
 * GET /user/vipLever
 * @returns {Promise<UserLeverDto>}
 */
export function getVipLever() {
	return request({
		url: '/user/vipLever',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 玩家 VIP 升级
 * POST /user/vipLeverUp
 * @returns {Promise<any>}
 */
export function vipLeverUp() {
	return request({
		url: '/user/vipLeverUp',
		method: 'POST'
	}).then(unwrapProResult)
}

/**
 * 玩家 VIP 奖励领取
 * GET /user/vipLever/create
 * @returns {Promise<any>}
 */
export function getVipReward() {
	return request({
		url: '/user/vipLever/create',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 获取 VIP 等级配置列表
 * GET /user/vipList
 * @returns {Promise<LeverDto[]>}
 */
export function getVipList() {
	return request({
		url: '/user/vipList',
		method: 'GET'
	}).then(unwrapProResult)
}
