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
 * GET /image/blist
 * 返回 { brandId, brandName, brandImg, brandIcon, gameCategoryList, isMaintain }
 * gameCategoryList: HomeGameViewBrandCategoryDto[] { categoryId, name, icon }
 */
export function getGameBrandList() {
	return request({
		url: '/image/blist',
		method: 'GET',
		silent: true
	}).then(unwrapProResult)
}

/**
 * 根据品牌分类获取游戏列表
 * GET /image/ng2?brandId=&categoryId=
 * categoryId 可选；首页不传，全部游戏页可按分类传
 * @param {number|string} brandId
 * @param {number|string} [categoryId]
 * @returns {Promise<Array>}
 */
export function getBrandGameList(brandId, categoryId) {
	const data = { brandId }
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
