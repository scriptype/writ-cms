const { join } = require('path')
const express = require('express')
const bodyParser = require('body-parser')
const portfinder = require('portfinder')
const apiRouter = require('./router/api')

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

      portfinder.basePort = port

      return portfinder.getPortPromise()
        .then(freePort => {
          return app.listen(freePort, () => {
            if (!silent) {
              console.log('Server has started listening on port:', freePort)
            }
          })
        })
        .catch(err => {
          console.error('Error finding available port:', err)
        })
    }
  }
}

module.exports = createServer
