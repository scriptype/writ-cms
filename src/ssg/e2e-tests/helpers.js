const { mkdtemp } = require('fs/promises')
const { tmpdir } = require('os')
const { join } = require('path')

const createUniqueTestDirectory = prefix => {
  return mkdtemp(join(tmpdir(), `${prefix}-`))
}

module.exports = {
  createUniqueTestDirectory
}
