<template>
	<view
		class="ci-wrap"
		:class="{
			'ci--focused': focused,
			'ci--error': hasError,
			'ci--disabled': disabled
		}"
	>
		<input
			class="ci-native"
			:type="nativeType"
			:inputmode="nativeInputmode"
			:value="formattedValue"
			:placeholder="placeholder"
			:maxlength="nativeMaxlength"
			:disabled="disabled"
			@input="onInput"
			@focus="onFocus"
			@blur="onBlur"
			@keydown.enter="onConfirm"
		/>
		<view
			v-if="type === 'password' || (clearable && hasValue && !disabled)"
			class="ci-actions"
		>
			<!-- 密码显示 / 隐藏 -->
			<view v-if="type === 'password'" class="ci-btn" @tap.stop="togglePwd">
				<uni-icons
					:type="showPwd ? 'eye' : 'eye-slash'"
					size="18"
					color="rgba(var(--th-tx-rgb), 0.78)"
				/>
			</view>
			<!-- 清除 -->
			<view v-if="clearable && hasValue && !disabled" class="ci-btn" @tap.stop="onClear">
				<uni-icons
					type="clear"
					size="18"
					color="rgba(var(--th-tx-rgb), 0.78)"
				/>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'CInput',
	props: {
		modelValue: { type: [String, Number], default: '' },
		type:        { type: String,  default: 'text'  },
		placeholder: { type: String,  default: ''      },
		inputmode:    { type: String,  default: ''      },
		maxlength:   { type: Number,  default: -1      },
		disabled:    { type: Boolean, default: false   },
		clearable:   { type: Boolean, default: true    },
		hasError:    { type: Boolean, default: false   },
		cardNumber:  { type: Boolean, default: false   },
		clabeNumber: { type: Boolean, default: false   }
	},
	emits: ['update:modelValue', 'input', 'focus', 'blur', 'confirm', 'clear'],
	data() {
		return {
			focused:  false,
			showPwd:  false,
			cardNumberValue: String(this.modelValue ?? ''),
			clabeNumberValue: String(this.modelValue ?? '')
		}
	},
	watch: {
		modelValue(value) {
			if (this.cardNumber) this.cardNumberValue = String(value ?? '')
			if (this.clabeNumber) this.clabeNumberValue = String(value ?? '')
		},
		cardNumber(enabled) {
			if (enabled) this.cardNumberValue = String(this.modelValue ?? '')
		},
		clabeNumber(enabled) {
			if (enabled) this.clabeNumberValue = String(this.modelValue ?? '')
		}
	},
	computed: {
		formattedValue() {
			if (this.cardNumber) return this.cardNumberValue
			if (this.clabeNumber) return this.clabeNumberValue
			return this.modelValue
		},
		formatType() {
			if (this.cardNumber) return 'card'
			if (this.clabeNumber) return 'clabe'
			return ''
		},
		hasValue() {
			return String(this.modelValue ?? '').length > 0
		},
		nativeType() {
			if (this.type === 'password') return this.showPwd ? 'text' : 'password'
			// H5 原生 number 会吞字母；登录账号等场景用 text + inputmode
			if (this.type === 'number') return 'text'
			return this.type
		},
		nativeMaxlength() {
			const n = Number(this.maxlength)
			return Number.isFinite(n) && n >= 0 ? n : undefined
		},
		nativeInputmode() {
			if (this.inputmode) return this.inputmode
			if (this.type === 'number') return 'numeric'
			return undefined
		}
	},
	methods: {
		readInputValue(e) {
			if (e && e.detail && e.detail.value != null) return String(e.detail.value)
			if (e && e.target && e.target.value != null) return String(e.target.value)
			return ''
		},
		onInput(e)   {
			const rawValue = this.readInputValue(e)
			const rawDigits = String(rawValue).replace(/\D/g, '')
			let value = rawValue
			if (this.formatType === 'card') value = rawDigits.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ').trim()
			if (this.formatType === 'clabe') value = this.formatClabe(rawDigits.slice(0, 18))
			// type=number 时仅保留数字（对齐原 uni number 输入）
			if (!this.formatType && this.type === 'number') value = rawDigits
			if (this.formatType) {
				if (e.detail) e.detail.value = value
				if (e.target) e.target.value = value
				if (e.currentTarget) e.currentTarget.value = value
				const valueKey = this.formatType === 'card' ? 'cardNumberValue' : 'clabeNumberValue'
				if (rawValue !== value && value === this[valueKey]) {
					this[valueKey] = ' '
					this.$nextTick(() => { this[valueKey] = value })
				} else {
					this[valueKey] = value
				}
			}
			this.$emit('update:modelValue', value)
			this.$emit('input', value)
		},
		onFocus(e)   { this.focused = true;  this.$emit('focus', e)   },
		onBlur(e)    { this.focused = false; this.$emit('blur', e)    },
		onConfirm(e) { this.$emit('confirm', e)                       },
		togglePwd()  { this.showPwd = !this.showPwd                   },
		onClear()    {
			if (this.disabled) return
			if (this.cardNumber) this.cardNumberValue = ''
			if (this.clabeNumber) this.clabeNumberValue = ''
			this.$emit('update:modelValue', '')
			this.$emit('input', '')
			this.$emit('clear')
		},
		formatClabe(value) {
			const digits = String(value || '').replace(/\D/g, '').slice(0, 18)
			return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 17), digits.slice(17, 18)]
				.filter(Boolean)
				.join(' ')
		}
	}
}
</script>

<style>
/* ─────────────────────────────────────────────────────────────────
   CInput 全局样式（不加 scoped）
   原因：uniapp H5 scoped CSS 可能延迟注入，导致首次渲染样式丢失；
         全局样式随页面 CSS 一起输出，首次绘制即生效。
   前缀 ci- 避免与其他组件冲突。
──────────────────────────────────────────────────────────────── */

.ci-wrap {
	display: flex;
	align-items: center;
	width: 100%;
	box-sizing: border-box;
	min-height: 80rpx;
	padding: 0 6rpx 0 20rpx;
	border: 1rpx solid rgba(var(--th-ink-rgb), 0.10);
	border-radius: 14rpx;
	background: rgba(var(--th-ink-rgb), 0.05);
	transition: border-color 0.2s ease, background 0.2s ease;
}

.ci-wrap.ci--focused {
	border-color: rgba(var(--th-accent-rgb), 0.45);
}

.ci-wrap.ci--error {
	border-color: rgba(var(--th-red-2-rgb), 0.50) !important;
	background: rgba(var(--th-red-2-rgb), 0.05) !important;
}

.ci-wrap.ci--disabled {
	border-color: rgba(var(--th-accent-rgb), 0.22);
	background: rgba(var(--th-accent-rgb), 0.08);
}

.ci-native {
	flex: 1;
	min-width: 0;
	height: 80rpx;
	line-height: 80rpx;
	color: rgba(var(--th-ink-rgb), 0.9);
	caret-color: rgba(var(--th-ink-rgb), 0.9);
	font-size: 26rpx;
	font-weight: 700;
	background: transparent;
	border: none;
	outline: none;
	-webkit-appearance: none;
	appearance: none;
}

.ci-native::placeholder {
	color: rgba(var(--th-tx-rgb), 0.52);
	font-size: 26rpx;
	font-weight: 400;
	opacity: 1;
}

.ci-native:disabled {
	color: rgba(var(--th-tx-rgb), 0.72);
	opacity: 1;
}

.ci-actions {
	display: flex;
	align-items: center;
	flex-shrink: 0;
}

.ci-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 56rpx;
	height: 56rpx;
}

</style>
