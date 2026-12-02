const { join } = require('path')
const _ = require('lodash')
const { makePermalink } = require('./contentModelHelpers')
const ContentModelNode = require('./ContentModelNode')
const { addLinkBack, serializeLinks, resolveLinks } = require('./linking')

class ContentModelResourceNode extends ContentModelNode {
  constructor(fsNode, context, parentSchema, settings = {}) {
    super(fsNode, context, parentSchema, settings)
    this.slug = this.title
    this.fileType = this.fsNode.fileType
    this.fileSize = this.fsNode.stats.size
    this.content = this.fsNode.content
    this.permalink = this.getPermalink()
    this.outputPath = this.getOutputPath()
    this.subtreeMatchers = this.getSubtreeMatchers()
    this.subtree = this.parseSubtree()
  }

  getPermalink() {
    return makePermalink(
      ..._.compact([
        this.context.peek()?.permalink,
        this.fsNode.name
      ])
    )
  }

  getOutputPath() {
    return join(
      ..._.compact([
        this.context.peek()?.outputPath,
        this.fsNode.name
      ])
    )
  }

  getSubtreeMatchers() {
    return {}
  }

  parseSubtree() {
    return {}
  }

  addLinkBack(post, key) {
    addLinkBack(this, post, key)
  }

  resolveLinks(nodes) {
    resolveLinks(this, nodes)
  }

  serializeLinks() {
    return serializeLinks(this)
  }

  afterEffects(/*contentModel*/) {}

  render(/*renderer*/) {}
}

module.exports = ContentModelResourceNode
