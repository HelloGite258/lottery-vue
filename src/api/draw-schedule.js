import { request } from './request.js'

function unwrapProResult(result) {
	if (result && typeof result === 'object' && result.success === false) {
		return Promise.reject(result)
	}

	return result && Object.prototype.hasOwnProperty.call(result, 'data') ? result.data : result
}

export function getHomeLotteryDrawSchedule() {
	return request({
		url: '/drawSchedule/getHomeLotteryDrawScheduleOutDto',
		method: 'GET'
	}).then(unwrapProResult)
}

export function getHomeLotteryNextDraw() {
	return request({
		url: '/drawSchedule/getHomeLotteryNextDraw',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 按日期查开奖记录。gameCode 可选:不传=后端默认 TRIS;自营赛车/飞机传其 produkCode(RACE_PLANE / RACE_CAR)。
 * page 可选 { pageNo, pageSize }:给了则后端分页(按开奖时间倒序只回该页);不给=整天全量(TRIS 旧行为)
 */
export function queryDrawScheduleResults(date, gameCode, page) {
	const data = { date }
	if (gameCode) data.gameCode = gameCode
	if (page && page.pageNo > 0 && page.pageSize > 0) {
		data.pageNo = page.pageNo
		data.pageSize = page.pageSize
	}
	return request({
		url: '/drawSchedule/queryDrawScheduleResults',
		method: 'GET',
		data
	}).then(unwrapProResult)
}

/**
 * 全量历史已开奖记录分页(不限日期,开奖时间倒序,只回已开奖):独立开奖历史页滚动翻页用。
 * @param gameCode produk_code,不传后端默认 TRIS
 * @param pageNo 从 1 起
 * @param pageSize 默认 50,后端上限 100
 */
export function queryDrawResultsHistory(gameCode, pageNo, pageSize) {
	const data = { pageNo, pageSize }
	if (gameCode) data.gameCode = gameCode
	return request({
		url: '/drawSchedule/queryDrawResultsHistory',
		method: 'GET',
		data
	}).then(unwrapProResult)
}

export function getLiveStream() {
	return request({
		url: '/drawSchedule/getLiveStream',
		method: 'GET'
	}).then(unwrapProResult)
}

// 查询 Phase5 近期开奖（PC 首页 / TRIS 侧栏），返回格式与 queryDrawScheduleResults 一致
export function queryDrawPhase5Results() {
	return request({
		url: '/drawSchedule/queryDrawPhase5Results',
		method: 'GET'
	}).then(unwrapProResult)
}

// 查询最近 5 天开奖结果，返回格式：{ 'YYYY-MM-DD': DrawScheduleResult[] }
export function queryDrawLast5DaysResults() {
	return request({
		url: '/drawSchedule/queryDrawLast5DaysResults',
		method: 'GET'
	}).then(unwrapProResult)
}

// 查询期数中奖统计
export function queryPeriodWinStat(periodNo) {
	return request({
		url: '/drawSchedule/queryPeriodWinStat',
		method: 'GET',
		data: { periodNo }
	}).then(unwrapProResult)
}

export function queryPeriodWinSummary(periodNo) {
	return request({
		url: '/drawSchedule/queryPeriodWinSummary',
		method: 'GET',
		data: { periodNo }
	}).then(unwrapProResult)
}

export function queryNumberTrend(matchesCode, size) {
	return request({
		url: '/drawSchedule/queryNumberTrend',
		method: 'GET',
		data: { matchesCode, size }
	}).then(unwrapProResult)
}

export function queryProduckList() {
	return request({
		url: '/drawSchedule/queryProduckList',
		method: 'GET'
	}).then(unwrapProResult)
}

/**
 * 可玩游戏站点列表(produk_active=1),游戏大厅按此实时渲染入口。
 * @returns {Promise<Array<{produkCode:string, produkName:string, playMode:string, scheduleType:string, intervalSeconds:number}>>}
 */
export function getPlayableProdukList() {
	return request({
		url: '/drawSchedule/queryPlayableProdukList',
		method: 'GET'
	}).then(unwrapProResult)
}

// 查询开放投注的赛程（7天，30+条），供投注页使用
export function queryOpenDrawSchedule() {
	return request({
		url: '/drawSchedule/queryOpenDrawSchedule',
		method: 'GET'
	}).then(unwrapProResult)
}

// 查询游戏奖项配置
// 废弃中:前端统一改走 queryGameBetConfig(gameCode)
export function queryGamePrizeConfig() {
	return request({
		url: '/drawSchedule/queryGamePrizeConfig',
		method: 'GET'
	}).then(unwrapProResult)
}

// 查询游戏投注配置（玩法分组、子玩法等）。
// gameCode=produk_code:不传后端默认 TRIS;自营游戏传对应 code(如 'RACE_PLANE',
// 返回 [{key,label,sort,children:[{playCode,label,prizeRate,minBetAmount,maxBetAmount,stepAmount,...}]}])
export function queryGameBetConfig(gameCode) {
	return request({
		url: '/drawSchedule/queryGameBetConfig',
		method: 'GET',
		data: gameCode ? { gameCode } : {}
	}).then(unwrapProResult)
}
