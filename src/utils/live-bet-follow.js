export function readLiveFollowPrefill(options) {
	if (!options || String(options.liveFollow || '') !== '1') return null
	try {
		const payload = uni.getStorageSync('LIVE_BET_FOLLOW_PREFILL')
		uni.removeStorageSync('LIVE_BET_FOLLOW_PREFILL')
		if (!payload || !payload.bet || !payload.bet.submitItem) return null
		return payload.bet
	} catch (error) {
		return null
	}
}

export function isAdvancedLiveBetPlay(item) {
	const code = String((item && item.playCode) || '').toUpperCase()
	const advancedCodes = [
		'SUM',
		'SPAN',
		'POSITION_BSOE',
		'SUM_BSOE',
		'PAIR',
		'PATTERN_COMBO',
		'STRAIGHT',
		'DRAGON_TIGER',
		'COMPOUND',
		'POSITION_DAN',
		'NO_POSITION_DAN',
		'DAN_TUO'
	]
	return advancedCodes.indexOf(code) !== -1
}

export function getLiveFollowModeParam(item) {
	const playCode = String((item && item.playCode) || '')
	const modeKey = String((item && item.modeKey) || '')
	const configCodeMap = {
		positionBsoe: 'POSITION_BSOE',
		sumBsoe: 'SUM_BSOE',
		positionDan: 'POSITION_DAN',
		noPositionDan: 'NO_POSITION_DAN',
		danTuo: 'DAN_TUO'
	}
	if (configCodeMap[modeKey]) return configCodeMap[modeKey]
	if (playCode === 'POSITION_DAN') return playCode
	if (playCode === 'NO_POSITION_DAN') return playCode
	if (modeKey.indexOf('_') !== -1) return modeKey
	if (playCode.indexOf('_') !== -1) return playCode
	return modeKey || playCode || (item && item.basePrizeRef) || ''
}

export function getLiveFollowTab(item) {
	return isAdvancedLiveBetPlay(item) ? 'advanced' : 'basic'
}

export function buildLiveFollowTrisEntry(item, periodNo) {
	const params = {
		liveFollow: '1'
	}
	if (periodNo) params.session = String(periodNo)
	const tab = getLiveFollowTab(item)
	if (tab === 'advanced') params.tab = tab
	params.mode = getLiveFollowModeParam(item)
	return params
}

export function applyLiveFollowNumbers(vm, item) {
	const nums = Array.isArray(item.numbers)
		? item.numbers.map((n) => Number(n)).filter((n) => Number.isFinite(n))
		: []
	if (!nums.length) return

	if (vm.isCompound) {
		vm.compoundDigits = [...new Set(nums)].sort((a, b) => a - b)
		return
	}

	const next = [null, null, null, null, null]
	const positions = Array.isArray(vm.activeNumberPositions) && vm.activeNumberPositions.length
		? vm.activeNumberPositions
		: (() => {
			const startIdx = Math.max(0, (vm.activeMode.startPos || 1) - 1)
			const count = vm.activeMode.count || nums.length
			const list = []
			for (let i = 0; i < count; i++) {
				const pos = startIdx + i
				if (pos >= 0 && pos < 5) list.push(pos)
			}
			return list
		})()
	const count = positions.length || nums.length
	const fill = nums.slice(0, count)
	fill.forEach((n, idx) => {
		const pos = positions[idx]
		if (pos >= 0 && pos < next.length) next[pos] = n
	})

	if (vm.activeMode.key === 'packs' && nums.length >= 5) {
		nums.slice(0, 5).forEach((n, idx) => {
			next[idx] = n
		})
	}
	vm.selectedNumbers = next
	if (typeof vm.focusFirstAvailableNumberSlot === 'function') {
		vm.focusFirstAvailableNumberSlot()
	} else {
		const lastPos = positions[Math.max(0, fill.length - 1)]
		vm.activeSlotIndex = lastPos != null ? lastPos : 0
	}
}

export function applyLiveFollowPrefill(vm, prefill) {
	if (!prefill || !prefill.submitItem || !vm.modeList || !vm.modeList.length) return false
	const item = prefill.submitItem

	const targetMode = vm.findModeByFocus({
		mode: getLiveFollowModeParam(item)
	})
	if (targetMode && vm.activeMode.key !== targetMode.key) {
		vm.selectMode(targetMode)
	}

	vm.activePickTab = 'manual'
	vm.unitPrice = Number(item.unitAmount || vm.activeLimits.minBet || 1)
	vm.unitPriceStr = String(vm.unitPrice)
	if (item.mpAuto && vm.activeMode.mpStatus !== false) {
		const { max, step } = vm.mpAmountConfig
		const nextMp = Math.min(max, step)
		vm.mpAmount = nextMp > 0 ? nextMp : 0
	} else {
		vm.mpAmount = Number(item.mpAmount || 0)
	}
	vm.mpAmountStr = String(vm.mpAmount)
	vm.packsMergeMode = !!item.mergeMode
	vm.locksMergeMode = !!item.mergeMode

	if (Array.isArray(item.positions)) {
		vm.selectedPositions = item.positions.map((n) => Number(n)).filter((n) => Number.isFinite(n))
	}
	if (Array.isArray(item.selectedKeys)) {
		vm.selectedBetItemKeys = [...item.selectedKeys]
		vm.sumSelectedKeys = [...item.selectedKeys]
	}
	if (item.sumItemKey) {
		vm.sumActiveItemKey = item.sumItemKey
	}
	if (Array.isArray(item.dragonPositions)) {
		vm.dtDragonPositions = item.dragonPositions.map((n) => Number(n)).filter((n) => Number.isFinite(n))
	}
	if (Array.isArray(item.tigerPositions)) {
		vm.dtTigerPositions = item.tigerPositions.map((n) => Number(n)).filter((n) => Number.isFinite(n))
	}
	if (Array.isArray(item.unposDigits)) {
		vm.unposDigits = item.unposDigits.map((n) => Number(n)).filter((n) => Number.isFinite(n))
	}
	if (item.unposN != null) {
		vm.unposN = Number(item.unposN) || vm.unposN
	}
	if (Array.isArray(item.danDigits)) {
		vm.dtuoDan = item.danDigits.map((n) => Number(n)).filter((n) => Number.isFinite(n))
	}
	if (Array.isArray(item.tuoDigits)) {
		vm.dtuoTuo = item.tuoDigits.map((n) => Number(n)).filter((n) => Number.isFinite(n))
	}
	if (Array.isArray(item.danRows)) {
		const rows = [[], [], [], [], []]
		const positions = []
		item.danRows.forEach((row) => {
			const pos = Number(row.position)
			if (!Number.isFinite(pos) || pos < 0 || pos > 4) return
			positions.push(pos)
			rows[pos] = Array.isArray(row.digits)
				? row.digits.map((n) => Number(n)).filter((n) => Number.isFinite(n))
				: []
		})
		vm.danPositions = positions
		vm.danDigits = rows
	}
	if (item.packsQuantities && typeof item.packsQuantities === 'object') {
		Object.keys(vm.packsQuantities).forEach((key) => {
			if (item.packsQuantities[key] != null) {
				vm.$set(vm.packsQuantities, key, Number(item.packsQuantities[key]) || 1)
			}
		})
	}

	applyLiveFollowNumbers(vm, item)
	const tip = vm.$t ? vm.$t('pc.tris.followFilled') : 'Follow bet applied'
	if (typeof vm.showTip === 'function') {
		vm.showTip(tip, 'success', 1200)
	}
	return true
}
