<template>
  <div class="uni-rich-text" v-html="html"></div>
</template>

<script>
import { sanitizeRichText } from '@/utils/safe-content.js'

function nodesToHtml(nodes) {
  if (nodes == null || nodes === false) return ''
  if (typeof nodes === 'string' || typeof nodes === 'number') {
    return sanitizeRichText(String(nodes))
  }
  if (Array.isArray(nodes)) {
    return nodes.map(nodesToHtml).join('')
  }
  if (typeof nodes === 'object') {
    const text = nodes.text != null ? nodes.text : nodes.content
    if (nodes.type === 'text' || (text != null && !nodes.name && !nodes.children)) {
      return sanitizeRichText(String(text || ''))
    }
    const tag = String(nodes.name || 'span').toLowerCase()
    const inner = nodesToHtml(nodes.children || [])
    return sanitizeRichText(`<${tag}>${inner}</${tag}>`)
  }
  return ''
}

export default {
  name: 'UniRichText',
  props: {
    nodes: { type: [String, Array, Object], default: '' }
  },
  computed: {
    html() {
      return nodesToHtml(this.nodes)
    }
  }
}
</script>

<style>
.uni-rich-text {
  display: block;
  word-break: break-word;
}
.uni-rich-text li {
  display: list-item;
  margin-left: 1.2em;
}
</style>
