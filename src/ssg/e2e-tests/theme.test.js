const { join } = require('path')
const test = require('ava')
const writ = require('..')
const { atomicFS } = require('../lib/fileSystemHelpers')
const { createUniqueTestDirectory } = require('./helpers')

test('Theme / Deleting theme folder will result in a fresh theme folder', async t => {
    t.plan(8)

    const testDir = await createUniqueTestDirectory('theme-deleted')
    const rootDirectory = testDir
    const exportDirectory = 'docs'
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory
      })

      await atomicFS.rm(join(testDir, themeDirectory))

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

      t.truthy(
        rootDirectoryContents.includes(exportDirectory),
        'Export directory is created'
      )

      t.truthy(
        exportDirectoryContents.includes('index.html'),
        'Export directory has index.html'
      )

      t.truthy(
        exportDirectoryContents.includes('assets'),
        'Export directory has assets'
      )

      t.truthy(
        rootDirectoryContents.includes(themeDirectory),
        'Theme directory is re-created'
      )

      t.truthy(
        themeDirectoryContents.includes('templates'),
        'Theme directory has templates'
      )

      t.truthy(
        themeDirectoryContents.includes('assets'),
        'Theme directory has assets'
      )

      t.truthy(
        themeDirectoryContents.includes('style.css'),
        'Theme directory has style.css'
      )

      t.truthy(
        themeDirectoryContents.includes('script.js'),
        'Theme directory has script.js'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test('Theme / Deleting theme/assets will not re-create theme/assets folder', async t => {
    t.plan(8)

    const testDir = await createUniqueTestDirectory('theme-assets-deleted')
    const rootDirectory = testDir
    const exportDirectory = 'docs'
    const themeDirectory = 'theme'
    const themeAssetsDirectory = 'assets'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory
      })

      const themeAssetsPath = join(testDir, themeDirectory, themeAssetsDirectory)
      await atomicFS.rm(themeAssetsPath)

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

      t.truthy(
        rootDirectoryContents.includes(exportDirectory),
        'Export directory is created'
      )

      t.truthy(
        exportDirectoryContents.includes('index.html'),
        'Export directory has index.html'
      )

      t.truthy(
        exportDirectoryContents.includes('assets'),
        'Export directory has assets'
      )

      t.truthy(
        rootDirectoryContents.includes(themeDirectory),
        'Theme directory is re-created'
      )

      t.truthy(
        themeDirectoryContents.includes('templates'),
        'Theme directory has templates'
      )

      t.falsy(
        themeDirectoryContents.includes('assets'),
        'Theme directory no longer has assets directory'
      )

      t.truthy(
        themeDirectoryContents.includes('style.css'),
        'Theme directory has style.css'
      )

      t.truthy(
        themeDirectoryContents.includes('script.js'),
        'Theme directory has script.js'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test('Theme / Deleting theme/templates means they are gone. No refreshing it.', async t => {
    t.plan(8)

    const testDir = await createUniqueTestDirectory('theme-templates-deleted')
    const rootDirectory = testDir
    const exportDirectory = 'docs'
    const themeDirectory = 'theme'
    const themeTemplatesDirectory = 'templates'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory: testDir
      })

      const { themeDirectory } = writ.getDefaultSettings()
      const themeTemplatesPath = join(testDir, themeDirectory, themeTemplatesDirectory)
      await atomicFS.rm(themeTemplatesPath)

      await writ.build({
        rootDirectory: testDir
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

      t.truthy(
        rootDirectoryContents.includes(exportDirectory),
        'Export directory is created'
      )

      t.truthy(
        exportDirectoryContents.includes('index.html'),
        'Export directory has index.html'
      )

      t.truthy(
        exportDirectoryContents.includes('assets'),
        'Export directory has assets'
      )

      t.truthy(
        rootDirectoryContents.includes(themeDirectory),
        'Theme directory is re-created'
      )

      t.falsy(
        themeDirectoryContents.includes('templates'),
        'Theme directory no longer has templates'
      )

      t.truthy(
        themeDirectoryContents.includes('assets'),
        'Theme directory has assets directory'
      )

      t.truthy(
        themeDirectoryContents.includes('style.css'),
        'Theme directory has style.css'
      )

      t.truthy(
        themeDirectoryContents.includes('script.js'),
        'Theme directory has script.js'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

  /*
test('Theme / "refreshTheme: true" will recreate theme folder', async t => {
    t.plan(1)

    const testDir = await createUniqueTestDirectory('theme-refresh')
    const rootDirectory = testDir
    const exportDirectory = 'docs'
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory: testDir
      })

      const myFile = 'my-file.js'
      await atomicFS.writeFile(join(testDir, themeDirectory, myFile), '')

      await writ.build({
        rootDirectory: testDir,
        refreshTheme: true
      })

      const themeDirectoryContents = await atomicFS.readdir(join(rootDirectory, themeDirectory))

      t.falsy(
        themeDirectoryContents.includes(myFile),
        'theme directory is refreshed and myFile is deleted like everything else'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test('Theme / theme/keep will protect things against "refreshTheme: true"', async t => {
    t.plan(3)

    const testDir = await createUniqueTestDirectory('theme-keep')
    const rootDirectory = testDir
    const exportDirectory = 'docs'
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory: testDir
      })

      const deletedFileName = 'deleted.css'
      await atomicFS.writeFile(join(testDir, themeDirectory, deletedFileName), '')

      const keptFileName = 'kept.css'
      await atomicFS.mkdir(join(testDir, themeDirectory, 'keep'))
      await atomicFS.writeFile(join(testDir, themeDirectory, 'keep', keptFileName), '')

      await writ.build({
        rootDirectory: testDir,
        refreshTheme: true
      })

      const themeDirectoryContents = await atomicFS.readdir(
        join(rootDirectory, themeDirectory)
      )
      const themeKeepDirectoryContents = await atomicFS.readdir(
        join(rootDirectory, themeDirectory, 'keep')
      )

      t.falsy(
        themeDirectoryContents.includes(deletedFileName),
        'theme directory is refreshed'
      )

      t.truthy(
        themeDirectoryContents.includes('keep'),
        'theme directory is refreshed'
      )

      t.truthy(
        themeKeepDirectoryContents.includes(keptFileName),
        'theme/keep/file is preserved'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test('Theme / theme/keep will recursively override custom theme paths', async t => {
    t.plan(3)

    const testDir = await createUniqueTestDirectory('theme-keep-override')
    const rootDirectory = testDir
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory: testDir
      })

      const themePath = join(testDir, themeDirectory)
      const keepPath = join(themePath, 'keep')
      const assetsPath = join(themePath, 'assets')

      // Count files in assets before override
      const assetsContentsBefore = await atomicFS.readdirRecursive(assetsPath)
      const fileCountBefore = assetsContentsBefore.filter(e => !e.isDirectory()).length

      // Create one customized file in keep
      await atomicFS.mkdir(join(keepPath, 'assets'), { recursive: true })
      await atomicFS.writeFile(
        join(keepPath, 'assets', 'custom.css'),
        'customized styles'
      )

      await writ.build({
        rootDirectory: testDir,
        refreshTheme: true
      })

      const assetsContentsAfter = await atomicFS.readdirRecursive(assetsPath)
      const fileCountAfter = assetsContentsAfter.filter(e => !e.isDirectory()).length

      const customCssContent = await atomicFS.readFile(join(assetsPath, 'custom.css'))

      t.is(
        customCssContent,
        'customized styles',
        'custom file from keep is applied'
      )

      t.truthy(
        fileCountAfter > 1,
        'assets folder contains multiple files'
      )

      t.is(
        fileCountAfter,
        fileCountBefore + 1,
        'assets folder has original files plus the new one (not replaced)'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test('Theme / theme/keep respects deep nesting without replacing parent folders', async t => {
    t.plan(2)

    const testDir = await createUniqueTestDirectory('theme-keep-deep-nesting')
    const rootDirectory = testDir
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory: testDir
      })

      const themePath = join(testDir, themeDirectory)
      const keepPath = join(themePath, 'keep')

      // Create deeply nested file in keep
      const deepPath = join(keepPath, 'deep', 'nested', 'folder', 'structure')
      await atomicFS.mkdir(deepPath)
      await atomicFS.writeFile(
        join(deepPath, 'custom.txt'),
        'deeply nested content'
      )

      await writ.build({
        rootDirectory: testDir,
        refreshTheme: true
      })

      const deepThemePath = join(
        themePath,
        'deep',
        'nested',
        'folder',
        'structure'
      )
      const deepContent = await atomicFS.readFile(
        join(deepThemePath, 'custom.txt')
      )

      t.is(
        deepContent,
        'deeply nested content',
        'deeply nested file from keep is applied'
      )

      const deepFolderContents = await atomicFS.readdir(deepThemePath)
      t.is(
        deepFolderContents.length,
        1,
        'deep folder only contains the custom file (no existing files to preserve)'
      )
    } finally {
      await atomicFS.rm(testDir)
    }
  })

test('Theme / when keep has a file where theme has a directory with the same name', async t => {
    t.plan(1)

    const testDir = await createUniqueTestDirectory('theme-keep-file-dir-collision')
    const rootDirectory = testDir
    const themeDirectory = 'theme'

    try {
      await atomicFS.mkdir(testDir)

      await writ.build({
        rootDirectory: testDir
      })

      const themePath = join(testDir, themeDirectory)
      const keepPath = join(themePath, 'keep')

      // Create a file in keep where theme likely has a directory
      // (assets exists in theme and has subdirectories)
      await atomicFS.mkdir(keepPath)
      await atomicFS.writeFile(
        join(keepPath, 'assets'),
        'file content'
      )

      try {
        await writ.build({
          rootDirectory: testDir,
          refreshTheme: true
        })
        t.fail('should have thrown an error when file collides with directory')
      } catch (e) {
        t.truthy(
          e,
          'error is thrown when file in keep tries to overwrite directory in theme'
        )
      }
    } finally {
      await atomicFS.rm(testDir)
    }
  })
  */
