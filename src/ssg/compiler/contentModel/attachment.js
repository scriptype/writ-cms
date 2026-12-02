const ContentModelResourceNode = require('../../lib/ContentModelResourceNode')

class Attachment extends ContentModelResourceNode {
  static serialize(attachment) {
    return attachment
  }

  constructor(fsNode, context, parentSchema, settings) {
    super(fsNode, context, parentSchema, settings)
  }

  render(renderer) {
    return renderer.copy({
      src: this.fsNode.absolutePath,
      dest: this.outputPath,
      recursive: !!this.fsNode.children
    })
  }
}

module.exports = Attachment
