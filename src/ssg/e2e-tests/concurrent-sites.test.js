/*
 * Starts five independent CMS sites, edits each site concurrently, and
 * verifies that their content remains isolated during creation and deletion.
 */

const { mkdtemp, mkdir, writeFile, readdir, readFile, rm } = require('fs/promises')
const { tmpdir } = require('os')
const { join } = require('path')
const { spawn } = require('child_process')
const { randomUUID } = require('crypto')
const test = require('ava')

const siteCount = 5

const waitForPort = child => new Promise((resolve, reject) => {
  let output = ''

  child.stdout.on('data', chunk => {
    output += chunk.toString()
    const match = output.match(/port:\s*(\d+)/)

    if (match) {
      resolve(Number(match[1]))
    }
  })

  child.once('error', reject)
  child.once('exit', code => {
    reject(new Error(`CMS process exited before starting: ${code}`))
  })
})

const request = async (port, path, options = {}) => {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, options)
  const body = await response.text()

  if (!response.ok) {
    throw new Error(
      `${options.method || 'GET'} ${path} failed with ${response.status}: ${body}`
    )
  }

  return body
}

const walk = async directory => {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const entryPath = join(directory, entry.name)

    if (entry.isDirectory()) {
      files.push(...await walk(entryPath))
    } else {
      files.push(entryPath)
    }
  }

  return files
}

const stopProcess = async child => {
  if (child.exitCode !== null) {
    return
  }

  await new Promise(resolve => {
    child.once('exit', resolve)
    child.kill('SIGTERM')
  })
}

test('Concurrent CMS sites remain isolated', async t => {
  const experimentToken = randomUUID()
  const experimentRoot = await mkdtemp(join(tmpdir(), 'writ-concurrency-'))
  // Keep concurrent test processes from competing for BrowserSync's default port.
  const previewPortBase = 20000 +
    ((parseInt(experimentToken.slice(0, 8), 16) + process.pid) % 30000)
  const sites = []

  try {
    for (let siteNumber = 1; siteNumber <= siteCount; siteNumber++) {
      const siteDirectory = join(experimentRoot, `site-${siteNumber}`)
      const collectionDirectory = join(siteDirectory, 'content', 'books')
      const previewPort = previewPortBase + siteNumber

      await mkdir(collectionDirectory, { recursive: true })
      await writeFile(join(collectionDirectory, 'collection.md'), '')
      await writeFile(
        join(siteDirectory, 'settings.json'),
        JSON.stringify({ previewPort })
      )

      sites.push({
        siteNumber,
        siteDirectory,
        process: spawn(
          process.execPath,
          ['src/cli/bin', 'start', siteDirectory],
          { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'] }
        )
      })
    }

    const cmsPorts = await Promise.all(
      sites.map(site => waitForPort(site.process))
    )

    t.is(
      new Set(cmsPorts).size,
      siteCount,
      'concurrent CMS processes receive unique ports'
    )

    for (let index = 0; index < sites.length; index++) {
      sites[index].cmsPort = cmsPorts[index]
      await request(sites[index].cmsPort, '/api/ssg/watch', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'start',
          rootDirectory: sites[index].siteDirectory,
          cli: true
        })
      })
    }

    const createdPosts = await Promise.all(sites.map(async site => {
      const content = `unique-content-site-${site.siteNumber}-${experimentToken}`
      const formData = new FormData()

      formData.append('data', JSON.stringify({
        title: `concurrent-site-${site.siteNumber}-${experimentToken}`,
        content,
        excerpt: '',
        extension: '.md',
        taxonomyPath: ['books']
      }))

      const response = await request(site.cmsPort, '/api/post', {
        method: 'POST',
        body: formData
      })

      return {
        ...site,
        content,
        path: JSON.parse(response).path
      }
    }))

    for (const site of createdPosts) {
      const files = await walk(site.siteDirectory)
      const contents = await Promise.all(
        files.map(file => readFile(file, 'utf8'))
      )

      const containsOwnContent = contents.some(content =>
        content.includes(site.content)
      )
      const containsOtherContent = createdPosts.some(otherSite => {
        return otherSite !== site &&
          contents.some(content => content.includes(otherSite.content))
      })

      t.truthy(
        containsOwnContent && !containsOtherContent,
        `site ${site.siteNumber} contains only its own post content`
      )
    }

    await Promise.all(createdPosts.map(site => request(
      site.cmsPort,
      `/api/post?path=${encodeURIComponent(site.path)}`,
      { method: 'DELETE' }
    )))

    for (const site of createdPosts) {
      const files = await walk(site.siteDirectory)
      const contents = await Promise.all(
        files.map(file => readFile(file, 'utf8'))
      )

      t.falsy(
        contents.some(content => content.includes(site.content)),
        `site ${site.siteNumber} no longer contains deleted content`
      )
    }
  } catch (error) {
    t.fail(error)
  } finally {
    await Promise.all(sites.map(site => stopProcess(site.process)))
    await rm(experimentRoot, { recursive: true, force: true })
  }
})
