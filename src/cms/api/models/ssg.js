const ssg = require('../../../ssg')

const createSSGModel = (state) => {
  return {
    async build({ mode, rootDirectory, refreshTheme, debug, cli }) {
      return state.setState(
        await ssg.build({
          mode,
          rootDirectory,
          refreshTheme,
          debug,
          cli
        })
      )
    },

    async watch({ mode, rootDirectory, refreshTheme, debug, cli }) {
      if (state.isWatching()) {
        if (state.isWatching(rootDirectory)) {
          console.log(`is already watching, not gonna do a thing (watching: ${rootDirectory})`)
          return false
        }
        console.log(`was watching another. stopping it so now watch: ${rootDirectory}`)
        await this.stopWatcher()
      }
      const { result, watcher } = await ssg.watch({
        mode,
        rootDirectory,
        refreshTheme,
        debug,
        cli,
        async onChange(buildPromise) {
          state.setState(await buildPromise)
        },
        skipRun: state.shouldSkipWatcherBuild
      })
      state.startWatcher({
        directory: rootDirectory,
        stop: watcher.stop,
        port: watcher.port
      })
      state.setState(result)
      return true
    },

    async stopWatcher() {
      if (!state.isWatching()) {
        return false
      }
      await state.stopWatcher()
      return true
    }
  }
}

module.exports = createSSGModel
