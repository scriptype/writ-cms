const net = require('net')
const test = require('tape')
const createServer = require('./index')

const createCMSServer = () => {
  return createServer({
    api: {},
    state: {}
  })
}

const getAvailablePort = async () => {
  const blocker = net.createServer()

  await new Promise((resolve, reject) => {
    blocker.once('error', reject)
    blocker.listen(0, resolve)
  })

  return {
    blocker,
    port: blocker.address().port
  }
}

test('CMS server retries when its requested port is occupied', async t => {
  const { blocker, port } = await getAvailablePort()
  const server = await createCMSServer().start({
    silent: true,
    port
  })

  t.notEqual(server.address().port, port, 'uses another port')

  await Promise.all([
    new Promise(resolve => blocker.close(resolve)),
    new Promise(resolve => server.close(resolve))
  ])
})

test('CMS servers starting concurrently receive different ports', async t => {
  const { blocker, port } = await getAvailablePort()
  const servers = await Promise.all([
    createCMSServer().start({ silent: true, port }),
    createCMSServer().start({ silent: true, port })
  ])

  t.notEqual(
    servers[0].address().port,
    servers[1].address().port,
    'concurrent servers use different ports'
  )

  await Promise.all([
    new Promise(resolve => blocker.close(resolve)),
    ...servers.map(server => new Promise(resolve => server.close(resolve)))
  ])
})

test('CMS server reports non-port startup errors', async t => {
  try {
    await createCMSServer().start({
      silent: true,
      port: -1
    })
    t.fail('should reject invalid ports')
  } catch (error) {
    t.equal(error.code, 'ERR_SOCKET_BAD_PORT', 'returns the startup error')
  }
})
