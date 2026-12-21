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
 * GET /image/ng2?brandId=
 * brandId 必填且必须是整数（后端报 500 Required Integer parameter 'brandId'）。
 * 取自 blist2 返回的 brandId 字段。
 * @param {number|string} brandId 品牌 id，取自 blist2 的 brandId
 * @param {number|string} [categoryId] 游戏分类 id，可选
 * @returns {Promise<Array>}
 */
export function getBrandGameList(brandId, categoryId) {
	// 后端要求 Integer：非数字一律不带，避免发出必然 500 的请求
	const id = Number(brandId)
	const data = {}
	if (Number.isInteger(id)) data.brandId = id
	if (categoryId != null && categoryId !== '') data.categoryId = categoryId
	return request({
		url: '/image/ng2',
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
