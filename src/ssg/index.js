const _ = require('lodash')
const slug = require('slug')
const Debug = require('./debug')
const Settings = require('./settings')
const Decorations = require('./decorations')
const createTheme = require('./theme')
const Hooks = require('./hooks')
const Expansions = require('./expansions')
const SiteDirectory = require('./site-directory')
const CNAME = require('./cname')
const FileSystemParser = require('./lib/FileSystemParser')
const ContentModel = require('./compiler/contentModel')
const Renderer = require('./compiler/renderer')
const Compiler = require('./compiler')
const Assets = require('./assets')
const Preview = require('./preview')
const Watcher = require('./watcher')

let buildPromise = Promise.resolve()

const runBuild = async ({
  mode = 'build',
  rootDirectory,
  refreshTheme,
  debug,
  cli
}) => {
  Debug.init(debug)
  Debug.timeStart('> total')
  await Settings.init({
    mode,
    rootDirectory
  })
  const settings = Settings.getSettings()
  await Expansions.init()
  const Theme = createTheme()
  Decorations.register(
    Theme.decorator(),
    Preview.decorator(),
    Expansions.decorator(),
    Hooks.decorator()
  )
  await Theme.init({
    refresh: refreshTheme
  })
  await SiteDirectory.create()
  await CNAME.create()

  const {
    fileSystemTree,
    contentModel,
    contentTypes
  } = await new Compiler({
    FileSystemParser,
    ContentModel,
    Renderer,
    debug: Debug,
    settings: {
      contentTypes: _.pick(settings, [
        'rootDirectory',
        'contentTypesDirectory'
      ]),
      fileSystemParser: _.pick(settings, [
        'rootDirectory',
        'contentDirectory',
        'IGNORE_PATHS_REG_EXP'
      ]),
      contentModel: {
        ..._.pick(settings, [
          'permalinkPrefix',
          'out',
          'defaultCategoryName',
          'assetsDirectory',
          'pagesDirectory',
          'homepageDirectory',
          'site',
          'mode'
        ]),
        debug: Debug.getDebug()
      }
    }
  }).compile()

  await Assets.copyAssets()

  Debug.timeEnd('> total')
  Debug.logTimes()

  return {
    settings,
    fileSystemTree,
    contentModel,
    contentTypes
  }
}

// In a concurrency scenario, we want to ensure that builds don't interfere.
const build = async buildOptions => {
  const nextBuild = buildPromise.then(() => runBuild(buildOptions))
  buildPromise = nextBuild.catch(() => {})
  return nextBuild
}

const watch = async ({
  mode = 'start',
  rootDirectory,
  refreshTheme,
  debug,
  cli,
  onChange = _=>_,
  skipRun = () => false
}) => {
  await Settings.init({
    mode,
    rootDirectory
  })
  const settings = Settings.getSettings()

  const buildOptions = {
    mode,
    rootDirectory,
    refreshTheme,
    debug,
    cli
  }

  const watcherOptions = {
    settings,
    silent: !buildOptions.cli,
    onChange() {
      if (skipRun()) {
        Debug.debugLog('skipping watcher build')
        return Promise.resolve()
      }
      const promise = build(buildOptions)
      onChange(promise)
      return promise
    }
  }

  const result = await build(buildOptions)
  const watcher = await Watcher.init(watcherOptions)

  return {
    result,
    watcher
  }
}

module.exports = {
  ...Hooks.api,
  build,
  watch,
  getDefaultSettings: Settings.getDefaultSettings,
  helpers: {
    slug
  }
}
