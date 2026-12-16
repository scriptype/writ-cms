const test = require('ava')
const {
  templateExtensions,
  isTemplateFile,
  isDataFile,
  makePermalink,
  makeDateSlug,
  sort,
  Markdown,
  safeStringify
} = require('./contentModelHelpers')

test('templateExtensions', t => {
  t.truthy(
    Array.isArray(templateExtensions),
    'is an array'
  )

  t.truthy(
    templateExtensions.includes('.hbs'),
    'includes .hbs'
  )

  t.truthy(
    templateExtensions.includes('.handlebars'),
    'includes .handlebars'
  )

  t.truthy(
    templateExtensions.includes('.md'),
    'includes .md'
  )

  t.truthy(
    templateExtensions.includes('.markdown'),
    'includes .markdown'
  )

  t.truthy(
    templateExtensions.includes('.txt'),
    'includes .txt'
  )

  t.truthy(
    templateExtensions.includes('.text'),
    'includes .text'
  )

  t.truthy(
    templateExtensions.includes('.html'),
    'includes .html'
  )

})

test('isTemplateFile', t => {
  t.truthy(
    isTemplateFile({ extension: '.hbs' }),
    'recognizes .hbs as template'
  )

  t.truthy(
    isTemplateFile({ extension: '.md' }),
    'recognizes .md as template'
  )

  t.truthy(
    isTemplateFile({ extension: '.html' }),
    'recognizes .html as template'
  )

  t.truthy(
    isTemplateFile({ extension: '.HBS' }),
    'case-insensitive: recognizes .HBS'
  )

  t.truthy(
    isTemplateFile({ extension: '.Markdown' }),
    'case-insensitive: recognizes .Markdown'
  )

  t.falsy(
    isTemplateFile({ extension: '.pdf' }),
    'does not recognize .pdf as template'
  )

  t.falsy(
    isTemplateFile({ extension: '.jpg' }),
    'does not recognize .jpg as template'
  )

  t.falsy(
    isTemplateFile({ extension: '' }),
    'does not recognize empty extension'
  )

})

test('isDataFile', t => {
  t.truthy(
    isDataFile({ extension: '.json' }),
    'recognizes .json as data file'
  )

  t.truthy(
    isDataFile({ extension: '.JSON' }),
    'case-insensitive: recognizes .JSON'
  )

  t.truthy(
    isDataFile({ extension: '.Json' }),
    'case-insensitive: recognizes .Json'
  )

  t.falsy(
    isDataFile({ extension: '.csv' }),
    'does not recognize .csv as data file'
  )

  t.falsy(
    isDataFile({ extension: '.xml' }),
    'does not recognize .xml as data file'
  )

  t.falsy(
    isDataFile({ extension: '.txt' }),
    'does not recognize .txt as data file'
  )

  t.falsy(
    isDataFile({ extension: '' }),
    'does not recognize empty extension'
  )

})

test('makePermalink', t => {
  t.is(
    makePermalink('blog', 'post', 'my-article'),
    'blog/post/my-article',
    'joins parts with forward slash'
  )

  t.is(
    makePermalink('/', 'blog', 'post'),
    '/blog/post',
    'handles leading slash'
  )

  t.is(
    makePermalink('/'),
    '/',
    'returns single slash when only slash provided'
  )

  t.is(
    makePermalink('home', '', 'page', ''),
    'home/page',
    'filters out empty string parts'
  )

  t.is(
    makePermalink('single'),
    'single',
    'handles single part'
  )

  t.is(
    makePermalink(''),
    '',
    'handles all empty parts'
  )

  t.is(
    makePermalink('/', 'guide', 'getting-started'),
    '/guide/getting-started',
    'combines slash with parts'
  )

})

test('makeDateSlug', t => {
  const date = new Date('2025-11-11')

  t.is(
    makeDateSlug(date),
    '2025-11-11',
    'converts date to ISO string date portion'
  )

  t.is(
    makeDateSlug(new Date('2024-01-05')),
    '2024-01-05',
    'handles single digit month and day'
  )

  t.is(
    makeDateSlug(new Date('2023-12-25')),
    '2023-12-25',
    'handles December date'
  )

})

test('sort with sortOrder 1 (ascending)', t => {
  const stringItems = [
    { name: 'Charlie', value: 30 },
    { name: 'Alice', value: 10 },
    { name: 'Bob', value: 20 }
  ]

  sort(stringItems, 'name', 1)

  t.is(
    stringItems[0].name,
    'Alice',
    'sorts strings in ascending order'
  )

  t.is(
    stringItems[1].name,
    'Bob',
    'maintains correct middle order'
  )

  t.is(
    stringItems[2].name,
    'Charlie',
    'maintains correct last order'
  )

  const numItems = [
    { name: 'a', value: 30 },
    { name: 'b', value: 10 },
    { name: 'c', value: 20 }
  ]

  sort(numItems, 'value', 1)

  t.is(
    numItems[0].value,
    10,
    'sorts numbers in ascending order'
  )

  t.is(
    numItems[1].value,
    20,
    'maintains correct numeric middle order'
  )

  t.is(
    numItems[2].value,
    30,
    'maintains correct numeric last order'
  )

})

test('sort with sortOrder -1 (descending)', t => {
  const stringItems = [
    { name: 'Charlie', value: 30 },
    { name: 'Alice', value: 10 },
    { name: 'Bob', value: 20 }
  ]

  sort(stringItems, 'name', -1)

  t.is(
    stringItems[0].name,
    'Charlie',
    'sorts strings in descending order'
  )

  t.is(
    stringItems[1].name,
    'Bob',
    'maintains correct middle order'
  )

  t.is(
    stringItems[2].name,
    'Alice',
    'maintains correct last order'
  )

  const numItems = [
    { name: 'a', value: 30 },
    { name: 'b', value: 10 },
    { name: 'c', value: 20 }
  ]

  sort(numItems, 'value', -1)

  t.is(
    numItems[0].value,
    30,
    'sorts numbers in descending order'
  )

  t.is(
    numItems[1].value,
    20,
    'maintains correct numeric middle order'
  )

  t.is(
    numItems[2].value,
    10,
    'maintains correct numeric last order'
  )

})

test('sort consistency between strings and numbers', t => {
  const mixedItems = [
    { label: 'First', priority: 3 },
    { label: 'Third', priority: 1 },
    { label: 'Second', priority: 2 }
  ]

  sort(mixedItems, 'label', 1)

  t.is(
    mixedItems[0].label,
    'First',
    'ascending sort works for strings'
  )

  sort(mixedItems, 'priority', 1)

  t.is(
    mixedItems[0].priority,
    1,
    'ascending sort works for numbers with same sortOrder'
  )

})

test('sort case-insensitive', t => {
  const items = [
    { name: 'charlie' },
    { name: 'Alice' },
    { name: 'Bob' }
  ]

  sort(items, 'name', 1)

  t.is(
    items[0].name,
    'Alice',
    'uppercase and lowercase treated the same in ascending order'
  )

  t.is(
    items[1].name,
    'Bob',
    'maintains correct middle order regardless of case'
  )

  t.is(
    items[2].name,
    'charlie',
    'maintains correct last order regardless of case'
  )

})

test('sort case-insensitive descending', t => {
  const items = [
    { name: 'alice' },
    { name: 'Charlie' },
    { name: 'bob' }
  ]

  sort(items, 'name', -1)

  t.is(
    items[0].name,
    'Charlie',
    'uppercase and lowercase treated the same in descending order'
  )

  t.is(
    items[1].name,
    'bob',
    'maintains correct middle order regardless of case'
  )

  t.is(
    items[2].name,
    'alice',
    'maintains correct last order regardless of case'
  )

})

test('sort with empty array', t => {
  const items = []

  sort(items, 'name', 1)

  t.is(
    items.length,
    0,
    'handles empty array without error'
  )

})

test('sort with single item', t => {
  const items = [
    { name: 'Alice' }
  ]

  sort(items, 'name', 1)

  t.is(
    items[0].name,
    'Alice',
    'single item remains unchanged'
  )

  t.is(
    items.length,
    1,
    'maintains single item array length'
  )

})

test('sort with identical values', t => {
  const items = [
    { name: 'Alice', id: 1 },
    { name: 'Alice', id: 2 },
    { name: 'Alice', id: 3 }
  ]

  sort(items, 'name', 1)

  t.deepEqual(
    items.map(i => i.id),
    [1, 2, 3],
    'preserves original order when all sort keys are identical'
  )

})

test('Markdown.parse', t => {
  const headingResult = Markdown.parse('# Hello World')

  t.truthy(
    headingResult.includes('<h1') &&
    headingResult.includes('Hello World') &&
    headingResult.includes('</h1>'),
    'converts markdown heading to HTML with h1 tags'
  )

  t.truthy(
    Markdown.parse('**bold text**').includes('<strong>bold text</strong>'),
    'converts markdown bold to HTML'
  )

  t.truthy(
    Markdown.parse('_italic text_').includes('<em>italic text</em>'),
    'converts markdown italic to HTML'
  )

  t.truthy(
    Markdown.parse('- item 1\n- item 2').includes('<li>'),
    'converts markdown list to HTML'
  )

  t.truthy(
    Markdown.parse('').length >= 0,
    'handles empty string'
  )

})

test('Markdown.parse removes zero-width characters', t => {
  const zeroWidthText = '\u200B# Heading'

  const result = Markdown.parse(zeroWidthText)

  t.falsy(
    result.includes('\u200B'),
    'removes zero-width space'
  )

})

test('Markdown.unescapeHandlebarsExpressions', t => {
  const escaped = '{{&gt; partial}}'

  t.truthy(
    Markdown.unescapeHandlebarsExpressions(escaped).includes('{{>'),
    'unescapes partial greater sign'
  )

  const helperEscaped = '{{helper &quot;value&quot; extra}}'

  t.truthy(
    Markdown.unescapeHandlebarsExpressions(helperEscaped).includes('{{helper "value"'),
    'unescapes helper quote entities'
  )

  const partialEscaped = '{{> partial &quot;arg&quot; more}}'

  t.truthy(
    Markdown.unescapeHandlebarsExpressions(partialEscaped).includes('{{> partial'),
    'unescapes partial quote entities'
  )

  const noEscapes = '{{normal}}'

  t.is(
    Markdown.unescapeHandlebarsExpressions(noEscapes),
    '{{normal}}',
    'leaves normal expressions unchanged'
  )

})

test('safeStringify basic usage', t => {
  const data = {
    name: 'John',
    age: 30,
    email: 'john@example.com'
  }

  const result = safeStringify({ data })

  t.is(
    result,
    '{"name":"John","age":30,"email":"john@example.com"}',
    'stringifies object to valid JSON'
  )

})

test('safeStringify with omit', t => {
  const data = {
    name: 'John',
    password: 'secret123',
    email: 'john@example.com'
  }

  const result = safeStringify({ data, omit: ['password'] })

  t.is(
    result,
    '{"name":"John","email":"john@example.com"}',
    'omits password field from stringified output'
  )

})

test('safeStringify with circular references', t => {
  const data = { name: 'John' }
  data.self = data

  const result = safeStringify({ data, stub: ['name'] })

  t.is(
    result,
    '{"name":"John","self":{"name":"John"}}',
    'handles circular references and stubs correctly'
  )

})

test('safeStringify with nested objects', t => {
  const data = {
    user: {
      name: 'John',
      profile: {
        bio: 'Developer'
      }
    }
  }

  const result = safeStringify({ data })

  t.is(
    result,
    '{"user":{"name":"John","profile":{"bio":"Developer"}}}',
    'stringifies nested objects correctly'
  )

})

test('safeStringify with arrays', t => {
  const data = {
    items: ['a', 'b', 'c'],
    count: 3
  }

  const result = safeStringify({ data })

  t.is(
    result,
    '{"items":["a","b","c"],"count":3}',
    'stringifies arrays correctly'
  )

})

test('safeStringify with null and undefined', t => {
  const data = {
    nullValue: null,
    undefinedValue: undefined,
    emptyString: ''
  }

  const result = safeStringify({ data })

  t.is(
    result,
    '{"nullValue":null,"emptyString":""}',
    'handles null and omits undefined in output'
  )

})
