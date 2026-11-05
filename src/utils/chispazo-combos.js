// CHISPAZO（28 选 N）组合工具：投注页与投注记录页共用

// 号码总数
export const CHISPAZO_NUMBER_MAX = 28

/**
 * 从 values 里按 size 生成组合文本（"1,2,3"），最多 max 条。
 * 组合总数可能到几十万，逐条渲染会卡死，所以生成侧一律封顶。
 */
export function chispazoCombinations(values, size, max) {
	if (size <= 1) return values.map((value) => String(value))
	if (values.length < size) return []
	const limit = Number(max) > 0 ? Number(max) : Infinity
	const result = []
	const path = []
	const walk = (start) => {
		if (result.length >= limit) return
		if (path.length === size) {
			result.push(path.join(','))
			return
		}
		for (let i = start; i < values.length; i += 1) {
			path.push(values[i])
			walk(i + 1)
			path.pop()
			if (result.length >= limit) return
		}
	}
	walk(0)
	return result
}

/**
 * 组合数 C(n, k)。列表本身有渲染上限，注数/金额只能用公式算。
 */
export function chispazoCombinationCount(n, k) {
	if (k <= 0 || k > n) return 0
	let result = 1
	for (let i = 1; i <= k; i += 1) {
		result = (result * (n - k + i)) / i
	}
	return Math.round(result)
}
