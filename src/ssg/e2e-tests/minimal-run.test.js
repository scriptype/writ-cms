const { join } = require('path')
const { atomicFS } = require('../lib/fileSystemHelpers')
const test = require('ava')
const writ = require('..')
const { createUniqueTestDirectory } = require('./helpers')

test("Minimal run / Build in empty directory", async t => {
    t.plan(8)

    const testDir = await createUniqueTestDirectory('minimal-run-empty-directory')
    const rootDirectory = testDir
    const exportDirectory = 'docs'
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory
      })

      const [
        rootDirectoryContents,
        exportDirectoryContents,
        themeDirectoryContents
      ] = await Promise.all([
        atomicFS.readdir(rootDirectory),
        atomicFS.readdir(join(rootDirectory, exportDirectory)),
        atomicFS.readdir(join(rootDirectory, themeDirectory))
      ])

      t.true(
        rootDirectoryContents.includes(exportDirectory),
        'Export directory is created'
      )

      t.true(
        exportDirectoryContents.includes('index.html'),
        'Export directory has index.html'
      )

      t.true(
        exportDirectoryContents.includes('assets'),
        'Export directory has assets'
      )

      t.true(
        rootDirectoryContents.includes(themeDirectory),
        'Theme directory is created'
      )

      t.true(
        themeDirectoryContents.includes('templates'),
        'Theme directory has templates'
      )

      t.true(
        themeDirectoryContents.includes('assets'),
        'Theme directory has assets'
      )

      t.true(
        themeDirectoryContents.includes('style.css'),
        'Theme directory has style.css'
      )

      t.true(
        themeDirectoryContents.includes('script.js'),
        'Theme directory has script.js'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test("Minimal run / Build with a single txt file", async t => {
    t.plan(3)

    const testDir = await createUniqueTestDirectory('minimal-run-single-file')
    const rootDirectory = testDir
    const exportDirectory = 'docs'

    try {
      await atomicFS.mkdir(testDir)
      await atomicFS.writeFile(
        join(testDir, 'hello.txt'),
        '# Title\n\nContent here'
      )

      await writ.build({
        rootDirectory: testDir
      })

      const [
        exportDirectoryContents,
        testFileContent
      ] = await Promise.all([
        atomicFS.readdir(join(rootDirectory, exportDirectory)),
        atomicFS.readFile(
          join(rootDirectory, exportDirectory, 'hello.html'),
          { encoding: 'utf-8' }
        )
      ])

      t.true(
        exportDirectoryContents.includes('hello.html'),
        'Text file rendered as HTML'
      )

      t.regex(
        testFileContent,
        /<h1 id="title">Title<\/h1>/,
        'Text file contains the rendered title'
      )

      t.regex(
        testFileContent,
        /<p>Content here<\/p>/,
        'Text file contains the rendered content'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test("Minimal run / Rebuild after deleting a file", async t => {
    t.plan(1)

    const testDir = await createUniqueTestDirectory('minimal-run-deleted-file')
    const rootDirectory = testDir
    const exportDirectory = 'docs'

    try {
      await atomicFS.mkdir(testDir)
      await atomicFS.writeFile(
        join(testDir, 'hello.txt'),
        '# Title\n\nContent here'
      )

      await writ.build({
        rootDirectory: testDir
      })

      await atomicFS.rm(join(testDir, 'hello.txt'))

      await writ.build({
        rootDirectory: testDir
      })

      const exportDirectoryContents = await atomicFS.readdir(join(rootDirectory, exportDirectory))

      t.false(
        exportDirectoryContents.includes('hello.html'),
        'Deleted file wasnt rendered anymore'
      )
    } finally {
      await atomicFS.rm(testDir, { recursive: true, force: true })
    }
  })
