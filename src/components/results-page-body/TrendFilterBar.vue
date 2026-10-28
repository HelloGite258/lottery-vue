<template>
	<view class="trend-filter-root">
		<view
			v-if="isPc && pcDropdownOpen"
			class="pc-filter-dismiss"
			@tap.stop="closePcDropdown"
			@click.stop="closePcDropdown"
		></view>

		<view class="trend-filter" :class="{ 'is-pc-filter': isPc, 'is-filter-open': isPc && pcDropdownOpen }">
			<view class="filter-dropdown-wrap">
				<view
					:class="['filter-pill', { 'is-open': isPc && pcDropdownOpen && pcDropdownType === 'matches' }]"
					@tap.stop="onPillTap('matches')"
					@click.stop="onPillTap('matches')"
				>
					<text>{{ selectedMatchesName }}</text>
					<uni-icons
						:type="isPc && pcDropdownOpen && pcDropdownType === 'matches' ? 'up' : 'down'"
						size="13"
						color="var(--th-tx-muted)"
					></uni-icons>
				</view>
				<view
					v-if="isPc && pcDropdownOpen && pcDropdownType === 'matches'"
					class="filter-dropdown"
					@tap.stop
					@click.stop
				>
					<scroll-view scroll-y class="filter-dropdown-scroll" :show-scrollbar="false">
						<view
							v-for="option in matchesOptions"
							:key="'match-' + option.value"
							:class="['filter-dropdown-option', { active: option.value === selectedMatchesIndex }]"
							@tap.stop="onOptionTap(option.value)"
							@click.stop="onOptionTap(option.value)"
						>
							<text>{{ option.label }}</text>
							<uni-icons
								v-if="option.value === selectedMatchesIndex"
								type="checkmarkempty"
								size="14"
								color="var(--th-accent)"
							></uni-icons>
						</view>
					</scroll-view>
				</view>
			</view>

			<view class="filter-dropdown-wrap compact-wrap">
				<view
					:class="['filter-pill', 'compact', { 'is-open': isPc && pcDropdownOpen && pcDropdownType === 'size' }]"
					@tap.stop="onPillTap('size')"
					@click.stop="onPillTap('size')"
				>
					<text>{{ $t('resultsPage.periodsShort', { count: selectedTrendSize }) }}</text>
					<uni-icons
						:type="isPc && pcDropdownOpen && pcDropdownType === 'size' ? 'up' : 'down'"
						size="13"
						color="var(--th-tx-muted)"
					></uni-icons>
				</view>
				<view
					v-if="isPc && pcDropdownOpen && pcDropdownType === 'size'"
					class="filter-dropdown"
					@tap.stop
					@click.stop
				>
					<view
						v-for="option in sizeOptions"
						:key="'size-' + option.value"
						:class="['filter-dropdown-option', { active: option.value === selectedSizeIndex }]"
						@tap.stop="onOptionTap(option.value)"
						@click.stop="onOptionTap(option.value)"
					>
						<text>{{ option.label }}</text>
						<uni-icons
							v-if="option.value === selectedSizeIndex"
							type="checkmarkempty"
							size="14"
							color="var(--th-accent)"
						></uni-icons>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	export default {
		name: 'TrendFilterBar',
		props: {
			isPc: {
				type: Boolean,
				default: false
			},
			selectedMatchesName: {
				type: String,
				default: ''
			},
			selectedTrendSize: {
				type: Number,
				default: 50
			},
			selectedMatchesIndex: {
				type: Number,
				default: 0
			},
			selectedSizeIndex: {
				type: Number,
				default: 0
			},
			selectorVisible: {
				type: Boolean,
				default: false
			},
			selectorType: {
				type: String,
				default: 'matches'
			},
			matchesOptions: {
				type: Array,
				default: () => []
			},
			sizeOptions: {
				type: Array,
				default: () => []
			}
		},
		data() {
			return {
				pcDropdownOpen: false,
				pcDropdownType: 'matches',
				lastActionAt: 0
			}
		},
		watch: {
			selectorVisible(visible) {
				if (!this.isPc && !visible) {
					this.pcDropdownOpen = false
				}
			}
		},
		methods: {
			guardAction(fn) {
				const now = Date.now()
				if (now - this.lastActionAt < 80) return
				this.lastActionAt = now
				fn()
			},
			onPillTap(type) {
				this.guardAction(() => {
					if (this.isPc) {
						this.togglePcDropdown(type)
						return
					}
					this.$emit('filter-open', type)
				})
			},
			onOptionTap(value) {
				this.guardAction(() => {
					if (this.isPc) {
						this.$emit('filter-select', value)
						this.closePcDropdown()
						return
					}
					this.$emit('filter-select', value)
				})
			},
			togglePcDropdown(type) {
				const nextType = type === 'size' ? 'size' : 'matches'
				if (this.pcDropdownOpen && this.pcDropdownType === nextType) {
					this.closePcDropdown()
					return
				}
				this.pcDropdownType = nextType
				this.pcDropdownOpen = true
				this.$emit('filter-open', nextType)
			},
			closePcDropdown() {
				if (!this.pcDropdownOpen) return
				this.pcDropdownOpen = false
				this.$emit('filter-close')
			}
		}
	}
</script>

<style>
	.trend-filter-root {
		position: relative;
	}

	.trend-filter.is-pc-filter.is-filter-open {
		position: relative;
		z-index: 101;
	}

	.pc-filter-dismiss {
		position: fixed;
		inset: 0;
		z-index: 90;
	}
</style>
