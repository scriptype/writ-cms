const { join } = require('path')
const express = require('express')
const bodyParser = require('body-parser')
const apiRouter = require('./router/api')

const listenOnAvailablePort = (app, port) => {
  return new Promise((resolve, reject) => {
    const server = app.listen(port)

    server.once('listening', () => {
      resolve(server)
    })

    server.once('error', error => {
      if (error.code !== 'EADDRINUSE') {
        reject(error)
        return
      }

      listenOnAvailablePort(app, port + 1)
        .then(resolve)
        .catch(reject)
    })
  })
}

const createServer = ({ api, state }) => {
  return {
    start({ silent = false, port = 8080 }) {
      const app = express()
      app.use(express.static(join(__dirname, 'public')))
      app.use(bodyParser.json())
      app.use((req, res, next) => {
        req.api = api
        next()
      })
      app.use('/api', apiRouter(state))

        return listenOnAvailablePort(app, port).then(server => {
          if (!silent) {
            console.log(
              'Server has started listening on port:',
              server.address().port
            )
          }

          return server
        })
    }
  }
}

module.exports = createServer
