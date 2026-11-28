import siteConfig from '@/config/site.js'
import { buildSignedRequest, syncServerTime } from '@/utils/sign.js'
import { getAuthSession } from '@/utils/auth-storage.js'
import { getDeviceId } from '@/utils/device-id.js'

/**
 * 聊天图片上传（走玩家服务的签名 + token 体系）。
 * multipart 不走统一 request 封装，这里手动拼签名头（与 red-money.js 的兜底上传同款）。
 * 服务端做魔数校验 + 重编码，消息系统只存返回的 URL。
 * @param {File|Blob|string} source 图片文件；字符串可为 blob: 或小程序临时路径
 * @returns {Promise<{url:string}>}
 */

/** 字符串路径（H5 blob: / 小程序临时路径）先转成可上传的 File/Blob */
function resolveUploadFile(source) {
	if (typeof source !== 'string') return Promise.resolve(source)
	return fetch(source)
		.then((resp) => resp.blob())
		.then((blob) => {
			let name = 'image.png'
			try {
				const last = String(source).split('?')[0].split('/').pop()
				if (last) name = decodeURIComponent(last) || name
			} catch (error) {}
			if (typeof File !== 'undefined') {
				return new File([blob], name, { type: blob.type || 'image/png' })
			}
			return blob
		})
}

/** 无文案的错误码：服务端多语站点只回机器码，具体提示由页面按 code 查语言包 */
const DEFAULT_UPLOAD_ERROR = 'IMAGE_UPLOAD_FAILED'

/**
 * 构造带 code 的上传错误。
 * 服务端把错误码放在 message 里返回（如 IMAGE_TOO_LARGE），这里原样带出去，
 * 页面用 code 映射到 i18n，绝不把服务端字符串直接弹给玩家。
 */
function uploadError(code) {
	const value = code || DEFAULT_UPLOAD_ERROR
	const err = new Error(value)
	err.code = value
	return err
}

export function uploadChatImage(source) {
	return resolveUploadFile(source).then((file) => new Promise((resolve, reject) => {
		try {
			const signed = buildSignedRequest({
				url: '/chat/uploadImage',
				method: 'POST',
				data: {},
				secret: siteConfig.signSecret
			})
			const baseApiUrl = String(siteConfig.baseApiUrl || '').replace(/\/$/, '')
			const path = String(signed.url || '').replace(/^\//, '')
			const token = getAuthSession().token || ''
			const deviceId = getDeviceId()
			const headers = {
				...signed.headers
			}
			if (deviceId) headers['X-Device-Id'] = deviceId
			if (token) headers.Authorization = token
			// 注意：不要手动设置 Content-Type，浏览器会带 multipart boundary
			const form = new FormData()
			form.append('file', file, file.name || 'image.png')

			fetch(baseApiUrl ? `${baseApiUrl}/${path}` : `/${path}`, {
				method: 'POST',
				headers,
				body: form,
				credentials: 'omit'
			}).then((resp) => {
				// 体积超限时经常不是后端在回话：nginx 413、容器 500 + HTML 错误页都会出现。
				// 这些情况按"图片太大"报，否则玩家只会看到一句没有信息量的"上传失败"。
				if (resp.status === 413) {
					return Promise.reject(uploadError('IMAGE_TOO_LARGE'))
				}
				return resp.text().then((text) => {
					let result = null
					try {
						result = text ? JSON.parse(text) : null
					} catch (parseError) {
						result = null
					}
					if (result == null) return Promise.reject(uploadError())
					if (result.success === false) return Promise.reject(uploadError(result.message))
					const data = result.data != null ? result.data : result.result
					if (data && data.url) return resolve(data)
					return Promise.reject(uploadError(result.message))
				})
			}).catch((e) => reject(e && e.code ? e : uploadError()))
		} catch (e) {
			reject(e && e.code ? e : uploadError())
		}
	}))
}
