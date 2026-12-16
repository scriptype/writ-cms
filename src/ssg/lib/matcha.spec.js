const test = require('ava')
const matcha = require('./matcha')

const FIXTURE_FS = {
  homepage: {
    name: 'homepage',
    children: [
      { name: 'home.md', extension: '.md', content: '' }
    ]
  },
  homepage2: {
    name: 'homepage',
    children: [
      { name: 'house.md', extension: '.md', content: '' }
    ]
  },
  category: {
    name: 'blog',
    children: [
      { name: 'index.md', extension: '.md', content: '' },
      { name: 'post1.md', extension: '.md', content: '' },
      { name: 'config.json', extension: '.json', content: '{}' },
      {
        name: 'subdir',
        children: [
          { name: 'index2.md', extension: '.md', content: '' }
        ]
      }
    ]
  },
  templateFile: {
    name: 'lorem.md',
    extension: '.md',
    content: ''
  },
  templateFile2: {
    name: 'ipsum.md',
    extension: '.md',
    content: ''
  },
  dataFile: {
    name: 'machinery.json',
    extension: '.json',
    content: '{}'
  },
  directoryNoIndex: {
    name: 'noindex',
    children: [
      { name: 'post1.md', extension: '.md', content: '' },
      { name: 'config.json', extension: '.json', content: '{}' }
    ]
  },
  jpegFile: {
    name: 'image.jpeg',
    extension: '.jpeg',
    content: ''
  }
}

test("matcha / true", t => {
    const matcher = matcha.true()

    t.truthy(
      matcher(FIXTURE_FS.templateFile),
      'always returns true'
    )

  })

test("matcha / false", t => {
    const matcher = matcha.false()

    t.falsy(
      matcher(FIXTURE_FS.templateFile),
      'always returns false'
    )

  })

test("matcha / either / matches single node when at least one matcher matches", t => {
      const matcher = matcha.either(
        matcha.templateFile({
          nameOptions: ['nonexistent']
        }),
        matcha.dataFile({
          nameOptions: ['machinery']
        })
      )

      t.truthy(
        matcher(FIXTURE_FS.dataFile),
        'matches when second matcher applies'
      )

    })

test("matcha / either / does not match single node when no matchers apply", t => {
      const matcher = matcha.either(
        matcha.templateFile({
          nameOptions: ['nonexistent']
        }),
        matcha.dataFile({
          nameOptions: ['other']
        })
      )

      t.falsy(
        matcher(FIXTURE_FS.dataFile),
        'does not match when no matchers apply'
      )

    })

test("matcha / either / works as children matcher in directory", t => {
      const matcher = matcha.directory({
        nameOptions: ['blog'],
        children: matcha.either(
          matcha.templateFile({
            nameOptions: ['nonexistent']
          }),
          matcha.dataFile({
            nameOptions: ['config']
          })
        )
      })

      t.truthy(
        matcher(FIXTURE_FS.category),
        'matches when one of the either matchers matches a child'
      )

    })

test("matcha / either / does not match directory children when none of either matchers match", t => {
      const matcher = matcha.directory({
        nameOptions: ['blog'],
        children: matcha.either(
          matcha.templateFile({
            nameOptions: ['nonexistent']
          }),
          matcha.dataFile({
            nameOptions: ['other']
          })
        )
      })

      t.falsy(
        matcher(FIXTURE_FS.category),
        'does not match when no either matchers match a child'
      )

    })

test("matcha / and / matches single node when all matchers match", t => {
      const matcher = matcha.and(
        matcha.directory({
          nameOptions: ['blog']
        }),
        matcha.directory({
          children: [
            matcha.dataFile({
              nameOptions: ['config']
            })
          ]
        })
      )

      t.truthy(
        matcher(FIXTURE_FS.category),
        'matches when all matchers apply'
      )

    })

test("matcha / and / does not match single node when not all matchers match", t => {
      const matcher = matcha.and(
        matcha.dataFile({
          nameOptions: ['data']
        }),
        matcha.templateFile({
          nameOptions: ['index']
        })
      )

      t.falsy(
        matcher(FIXTURE_FS.dataFile),
        'does not match when not all matchers apply'
      )

    })

test("matcha / and / works as children matcher in directory", t => {
      const matcher = matcha.directory({
        nameOptions: ['blog'],
        children: matcha.and(
          matcha.templateFile({
            nameOptions: ['index']
          }),
          matcha.dataFile({
            nameOptions: ['config']
          })
        )
      })

      t.truthy(
        matcher(FIXTURE_FS.category),
        'matches when all and matchers match children'
      )

    })

test("matcha / and / does not match when not all matchers match", t => {
      const matcher = matcha.directory({
        nameOptions: ['blog'],
        children: matcha.and(
          matcha.templateFile({
            nameOptions: ['nonexistent']
          }),
          matcha.dataFile({
            nameOptions: ['config']
          })
        )
      })

      t.falsy(
        matcher(FIXTURE_FS.category),
        'does not match when not all and matchers match'
      )

    })

test("matcha / directory / matches directory with specified name", t => {
      const matcher = matcha.directory({
        nameOptions: ['homepage']
      })

      t.truthy(
        matcher(FIXTURE_FS.homepage),
        'matches directory with correct name'
      )

      t.falsy(
        matcher(FIXTURE_FS.category),
        'rejects directory with different name'
      )

      t.falsy(
        matcher(FIXTURE_FS.templateFile),
        'rejects non-directory'
      )

    })

test("matcha / directory / matches any directory when nameOptions absent", t => {
      const matcher = matcha.directory({})

      t.truthy(
        matcher(FIXTURE_FS.homepage),
        'matches directory'
      )

      t.truthy(
        matcher(FIXTURE_FS.category),
        'matches another directory'
      )

      t.falsy(
        matcher(FIXTURE_FS.templateFile),
        'rejects file'
      )

    })

test("matcha / directory / validates children via matcher functions", t => {
      const matcher = matcha.directory({
        nameOptions: ['blog'],
        children: [
          matcha.templateFile({
            nameOptions: ['index']
          })
        ]
      })

      t.truthy(
        matcher(FIXTURE_FS.category),
        'matches when child satisfies matcher'
      )

    })

test("matcha / directory / supports recursive child search", t => {
      const matcher = matcha.directory({
        childSearchDepth: 1,
        children: [
          matcha.templateFile({
            nameOptions: ['index2']
          })
        ]
      })

      t.truthy(
        matcher(FIXTURE_FS.category),
        'finds child at nested depth'
      )

    })

test("matcha / directory / does not match nested child without childSearchDepth", t => {
      const matcher = matcha.directory({
        children: [
          matcha.templateFile({
            nameOptions: ['index2']
          })
        ]
      })

      t.falsy(
        matcher(FIXTURE_FS.category),
        'does not find file nested in subdirectory without recursive search'
      )

    })

test("matcha / dataFile / matches data file with name", t => {
      const matcher = matcha.dataFile({
        nameOptions: ['machinery']
      })

      t.truthy(
        matcher(FIXTURE_FS.dataFile),
        'matches data file with matching name'
      )

    })

test("matcha / dataFile / does not match template file", t => {
      const matcher = matcha.dataFile({
        nameOptions: ['config']
      })

      t.falsy(
        matcher(FIXTURE_FS.templateFile),
        'does not match template file'
      )

    })

test("matcha / dataFile / does not match non-data file type", t => {
      const matcher = matcha.dataFile({
        nameOptions: ['image']
      })

      t.falsy(
        matcher(FIXTURE_FS.jpegFile),
        'does not match jpeg file'
      )

    })

test("matcha / templateFile / matches template file with name", t => {
      const matcher = matcha.templateFile({
        nameOptions: ['lorem']
      })

      t.truthy(
        matcher(FIXTURE_FS.templateFile),
        'matches template file with matching name'
      )

    })

test("matcha / templateFile / does not match data file", t => {
      const matcher = matcha.templateFile({
        nameOptions: ['data']
      })

      t.falsy(
        matcher(FIXTURE_FS.dataFile),
        'does not match data file'
      )

    })

test("matcha / templateFile / does not match non-template file type", t => {
      const matcher = matcha.templateFile({
        nameOptions: ['image']
      })

      t.falsy(
        matcher(FIXTURE_FS.jpegFile),
        'does not match jpeg file'
      )

    })

test("matcha / folderable / matches any template file", t => {
      const matcher = matcha.folderable()

      t.truthy(
        matcher(FIXTURE_FS.templateFile),
        'matches template file'
      )

    })

test("matcha / folderable / matches standalone template file with name constraint", t => {
      const matcher = matcha.folderable({
        nameOptions: {
          standalone: ['lorem']
        }
      })

      t.truthy(
        matcher(FIXTURE_FS.templateFile),
        'matches standalone file with matching name'
      )

    })

test("matcha / folderable / does not match standalone file with non-matching name", t => {
      const matcher = matcha.folderable({
        nameOptions: {
          standalone: ['other']
        }
      })

      t.falsy(
        matcher(FIXTURE_FS.templateFile),
        'does not match standalone file without matching name'
      )

    })

test("matcha / folderable / matches directory with index file", t => {
      const matcher = matcha.folderable({
        nameOptions: {
          index: ['home']
        }
      })

      t.truthy(
        matcher(FIXTURE_FS.homepage),
        'matches directory containing index file'
      )

    })

test("matcha / folderable / does not match directory without index child", t => {
      const matcher = matcha.folderable({
        nameOptions: {
          index: ['index']
        }
      })

      t.falsy(
        matcher(FIXTURE_FS.directoryNoIndex),
        'does not match directory without index file'
      )

    })

test("matcha / folderable / does not match non-template files", t => {
      const matcher = matcha.folderable()

      t.falsy(
        matcher(FIXTURE_FS.jpegFile),
        'does not match jpeg file'
      )

    })

test("matcha / folderable / matches with all nameOptions: standalone, index, and folder", t => {
      const matcher = matcha.folderable({
        nameOptions: {
          standalone: ['lorem'],
          index: ['home'],
          folder: ['homepage']
        }
      })

      t.truthy(
        matcher(FIXTURE_FS.templateFile),
        'matches standalone file with correct name'
      )

      t.falsy(
        matcher(FIXTURE_FS.templateFile2),
        'does not match standalone file with different name'
      )

      t.truthy(
        matcher(FIXTURE_FS.homepage),
        'matches directory with correct name and index file'
      )

      t.falsy(
        matcher(FIXTURE_FS.homepage2),
        'does not match directory with different index file'
      )

      t.falsy(
        matcher(FIXTURE_FS.category),
        'does not match directory with different name'
      )

    })
