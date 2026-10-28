<!--
	统一 SVG 图标渲染组件（easycom 自动注册，无需 import）

	<svg-icon name="gift" :size="34" color="var(--th-accent-2)" />

	name   图标名，见 utils/svg-icons.js
	size   尺寸（rpx，按 viewBox 比例自动换算宽高，非正方形图标不会变形）
	color  颜色，默认 currentColor（继承父级文字色，深浅主题自动跟随）
-->
<template>
	<svg
		v-if="icon"
		class="svg-icon"
		:viewBox="icon.viewBox"
		:style="rootStyle"
		xmlns="http://www.w3.org/2000/svg"
		aria-hidden="true"
	>
		<path
			v-for="(item, index) in normalizedPaths"
			:key="index"
			:d="item.d"
			:fill="item.fill"
			:stroke="item.stroke"
			:stroke-width="item.strokeWidth"
			:stroke-linejoin="item.strokeLinejoin"
			:stroke-linecap="item.strokeLinecap"
		/>
	</svg>
</template>

<script>
	import { getSvgIcon } from '@/utils/svg-icons.js'

	export default {
		name: 'SvgIcon',
		props: {
			name: {
				type: String,
				required: true
			},
			size: {
				type: [Number, String],
				default: 32
			},
			color: {
				type: String,
				default: 'currentColor'
			}
		},
		computed: {
			icon() {
				const icon = getSvgIcon(this.name)
				if (!icon) console.warn('[svg-icon] 未注册的图标:', this.name)
				return icon
			},
			normalizedPaths() {
				if (!this.icon) return []
				return (this.icon.paths || []).map((item) => {
					// 字符串形式即纯路径，填充色交给 color；对象形式可自带描边/多色
					if (typeof item === 'string') return { d: item, fill: 'currentColor' }
					return { fill: 'currentColor', ...item }
				})
			},
			// size 视作高度，宽度按 viewBox 宽高比换算，避免非正方形图标（如皇冠 1138×1024）被拉伸
			// 内联样式不能写 rpx：浏览器会丢弃非法单位，图标宽高变成 0；与 vite 编译期 rpx 规则一致用 calc
			rootStyle() {
				const height = Number(this.size) || 32
				const parts = String(this.icon && this.icon.viewBox || '0 0 1 1').trim().split(/\s+/)
				const ratio = (Number(parts[2]) || 1) / (Number(parts[3]) || 1)
				const width = Number((height * ratio).toFixed(2))
				const rpx = (n) => `calc(${n} * 100vw / 750)`
				return {
					width: rpx(width),
					height: rpx(height),
					color: this.color
				}
			}
		}
	}
</script>

<style scoped>
	.svg-icon {
		display: block;
		flex-shrink: 0;
	}
</style>
