import localConfig from './config.local.js'
import prodConfig from './config.prod.js'

const env = process.env.NODE_ENV

const config = env === 'production'
  ? prodConfig
  : localConfig

export const siteConfig = config

export default config
