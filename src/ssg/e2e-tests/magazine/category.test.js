/*
 * Category Page Tests
 *
 * Tests that verify category pages within collections:
 *   - Individual category pages display correctly
 *   - Facet browse pages are rendered correctly for categories
 *   - Facet name pages are rendered correctly for categories
 *   - Facet value pages are rendered correctly for categories
 *   - Facet pages are not created for categories with zero used facets
 */

const { join } = require('path')
const { mkdir, rm, readFile, cp, stat } = require('fs/promises')
const test = require('ava')
const { load } = require('cheerio')
const writ = require('../..')
const { FIXTURE_CONTENT_MODEL } = require('./fixtures/model')
const {
  FACET_BROWSE_PATH,
  getUsedFacets,
  getExpectedFacetValues,
  getFacetValueSlug,
  getFacetValueTitle
} = require('./helpers')
const { createUniqueTestDirectory } = require('../helpers')

const fixturesDirectory = join(__dirname, 'fixtures', 'fs')
let testDirectory
let rootDirectory
let exportDirectory

/*
 * Recursively collects all posts from a category and its subcategories.
 */
const flattenCategoryPosts = (category) => {
  let allPosts = [...(category.posts || [])]

  if (Array.isArray(category.categories)) {
    for (const subCategory of category.categories) {
      allPosts = [...allPosts, ...flattenCategoryPosts(subCategory)]
    }
  }

  return allPosts
}

/*
 * Recursively processes categories for facet-related testing.
 * Accepts a testLogic callback that defines what assertions to run.
 * This helper is only used by category tests.
 */
const processCategoryFacets = async (
  collection,
  category,
  testLogic,
  parentPath = ''
) => {
  const categoryPath = parentPath ?
    `${parentPath}/${category.slug}` :
    category.slug

  const usedFacets = getUsedFacets(
    category.categories,
    category.posts,
    collection.facets
  )

  await testLogic(collection, category, categoryPath, usedFacets)

  if (Array.isArray(category.categories)) {
    for (const subCategory of category.categories) {
      await processCategoryFacets(
        collection,
        subCategory,
        testLogic,
        categoryPath
      )
    }
  }
}

test.before(async () => {
  testDirectory = await createUniqueTestDirectory(
    'e2e-magazine-categories-build'
  )
  rootDirectory = testDirectory
  exportDirectory = 'docs'

  try {
    await mkdir(testDirectory, { recursive: true })
    await cp(fixturesDirectory, rootDirectory, { recursive: true })

    await writ.build({
      rootDirectory,
      refreshTheme: true
    })
  } catch (err) {
    throw new Error(`Build magazine test failed: ${err.message}`)
  }
})

test.after.always(async () => {
  if (testDirectory) {
    await rm(testDirectory, { recursive: true, force: true })
  }
})

test("E2E Magazine - Category Pages / Verify individual category pages", async t => {
    const processCategoryPages = async (
      collection,
      category,
      categoryPath,
      parentPath = ''
    ) => {
      if (category.isDefaultCategory) {
        return
      }

      const categoryIndexPath = join(
        rootDirectory,
        exportDirectory,
        collection.slug,
        categoryPath,
        'index.html'
      )

      let $
      try {
        const categoryHtml = await readFile(
          categoryIndexPath,
          { encoding: 'utf-8' }
        )

        $ = load(categoryHtml)
      } catch (err) {
        t.fail(
          `${collection.slug}/${categoryPath} index.html: ${err.message}`
        )
        return
      }

      const siteTitle = $('[data-site-title]').text()
      t.is(
        siteTitle,
        'Web Magazine',
        `${collection.slug}/${categoryPath} has correct site title`
      )

      const titleLink = $('[data-title]')
      t.is(
        titleLink.text(),
        category.title,
        `${collection.slug}/${categoryPath} displays category title`
      )

      if (category.content) {
        const contentElement = $('[data-content]')
        t.truthy(
          contentElement.html().includes(category.content),
          `${collection.slug}/${categoryPath} contains category content`
        )
      }

      const usedFacets = getUsedFacets(
        category.categories,
        category.posts,
        collection.facets
      )

      const facetBrowseLink = $('[data-facet-browse-link]')
      const facetLinks = $('[data-facet-link]').toArray()
      const postLinks = $('[data-post-link]').toArray()
      const categoryLinks = $('[data-category-link]').toArray()

      if (usedFacets.size) {
        t.is(
          facetBrowseLink.length,
          1,
          `${collection.slug}/${categoryPath} has browse facets link`
        )
      }

      const allUsedFacetsLinked = Array.from(usedFacets).every(facet => {
        return facetLinks.some(link => {
          const linkText = $(link).text()
          const linkHref = $(link).attr('href')
          return linkText === facet && linkHref.includes(`/${facet}`)
        })
      })

      t.truthy(
        allUsedFacetsLinked,
        `${collection.slug}/${categoryPath} displays all used facets with correct links`
      )

      const unusedFacets = collection.facets.filter(
        facet => !usedFacets.has(facet)
      )
      const noUnusedFacetsLinked = unusedFacets.every(facet => {
        return !facetLinks.some(link => {
          const linkText = $(link).text()
          const linkHref = $(link).attr('href')
          return linkText === facet && linkHref.includes(`/${facet}`)
        })
      })

      t.truthy(
        noUnusedFacetsLinked,
        `${collection.slug}/${categoryPath} does not display unused facets`
      )

      const categoryPosts = flattenCategoryPosts(category)

      const allPostsLinked = categoryPosts.every(post => {
        return postLinks.some(link => {
          const linkText = $(link).text()
          const linkHref = $(link).attr('href')
          return linkText === post.title && linkHref === post.permalink
        })
      })

      t.truthy(
        allPostsLinked,
        `${collection.slug}/${categoryPath} displays all posts with correct links`
      )

      if (category.categories.length) {
        const directSubcategoriesPresent = category.categories.every(
          subcat => {
            const subcategoryHref = `/${collection.slug}/${categoryPath}/${subcat.slug}`
            return categoryLinks.some(link => {
              const linkText = $(link).text()
              const linkHref = $(link).attr('href')
              return linkText === subcat.title && linkHref === subcategoryHref
            })
          }
        )

        t.truthy(
          directSubcategoriesPresent,
          `${collection.slug}/${categoryPath} displays all direct subcategories with correct links`
        )

        const allSubcategoryPostsDisplayed = category.categories.every(
          subcat => {
            const subcatPosts = flattenCategoryPosts(subcat)
            return subcatPosts.every(post => {
              return postLinks.some(link => {
                const linkText = $(link).text()
                const linkHref = $(link).attr('href')
                return linkText === post.title && linkHref === post.permalink
              })
            })
          }
        )

        t.truthy(
          allSubcategoryPostsDisplayed,
          `${collection.slug}/${categoryPath} displays all posts from direct subcategories`
        )
      }

      if (category.contentType === 'Technology') {
        t.is(
          $('[data-template-text]').text(),
          'Welcome to technology template!',
          `${collection.slug}/${categoryPath} renders technology template`
        )

        const technologyTitle = $('[data-technology-title]').text()
        t.is(
          technologyTitle,
          category.title,
          `technology.title works`
        )

        const technologyCategoriesLength = parseInt($('[data-technology-categories-length]').text())
        t.is(
          technologyCategoriesLength,
          category.categories.length,
          `technology.categories.length is correct`
        )

        const technologyTechniquesLength = parseInt($('[data-technology-techniques-length]').text())
        t.is(
          technologyTechniquesLength,
          category.categories.length,
          `technology.techniques.length is correct`
        )

        const technologyPostsLength = parseInt($('[data-technology-posts-length]').text())
        t.is(
          technologyPostsLength,
          categoryPosts.length,
          `technology.posts.length is correct`
        )

        const technologyDemosLength = parseInt($('[data-technology-demos-length]').text())
        t.is(
          technologyDemosLength,
          categoryPosts.length,
          `technology.demos.length is correct`
        )

        const categoryTitle = $('[data-category-title]').text()
        t.is(
          categoryTitle,
          technologyTitle,
          `category.title works`
        )

        const categoryCategoriesLength = parseInt($('[data-category-categories-length]').text())
        t.is(
          categoryCategoriesLength,
          technologyCategoriesLength,
          `category.categories.length is correct`
        )

        const categoryTechniquesLength = parseInt($('[data-category-techniques-length]').text())
        t.is(
          categoryTechniquesLength,
          technologyTechniquesLength,
          `category.techniques.length is correct`
        )

        const categoryPostsLength = parseInt($('[data-category-posts-length]').text())
        t.is(
          categoryPostsLength,
          technologyPostsLength,
          `category.posts.length is correct`
        )

        const categoryDemosLength = parseInt($('[data-category-demos-length]').text())
        t.is(
          categoryDemosLength,
          technologyDemosLength,
          `category.demos.length is correct`
        )
      }

      if (category.contentType === 'Technique') {
        t.is(
          $('[data-template-text]').text(),
          'Welcome to technique template!',
          `${collection.slug}/${categoryPath} renders technique template`
        )

        const techniqueTitle = $('[data-technique-title]').text()
        t.is(
          techniqueTitle,
          category.title,
          `technique.title works`
        )

        const techniqueCategoriesLength = parseInt($('[data-technique-categories-length]').text())
        t.is(
          techniqueCategoriesLength,
          category.categories.length,
          `technique.categories.length is correct`
        )

        const techniqueTechniquesLength = parseInt($('[data-technique-techniques-length]').text())
        t.is(
          techniqueTechniquesLength,
          category.categories.length,
          `technique.techniques.length is correct`
        )

        const techniquePostsLength = parseInt($('[data-technique-posts-length]').text())
        t.is(
          techniquePostsLength,
          categoryPosts.length,
          `technique.posts.length is correct`
        )

        const techniqueDemosLength = parseInt($('[data-technique-demos-length]').text())
        t.is(
          techniqueDemosLength,
          categoryPosts.length,
          `technique.demos.length is correct`
        )

        const categoryTitle = $('[data-category-title]').text()
        t.is(
          categoryTitle,
          techniqueTitle,
          `category.title works`
        )

        const categoryCategoriesLength = parseInt($('[data-category-categories-length]').text())
        t.is(
          categoryCategoriesLength,
          techniqueCategoriesLength,
          `category.categories.length is correct`
        )

        const categoryTechniquesLength = parseInt($('[data-category-techniques-length]').text())
        t.is(
          categoryTechniquesLength,
          techniqueTechniquesLength,
          `category.techniques.length is correct`
        )

        const categoryPostsLength = parseInt($('[data-category-posts-length]').text())
        t.is(
          categoryPostsLength,
          techniquePostsLength,
          `category.posts.length is correct`
        )

        const categoryDemosLength = parseInt($('[data-category-demos-length]').text())
        t.is(
          categoryDemosLength,
          techniqueDemosLength,
          `category.demos.length is correct`
        )
      }

      if (Array.isArray(category.categories)) {
        for (const subCategory of category.categories) {
          const subcategoryPath = `${categoryPath}/${subCategory.slug}`
          await processCategoryPages(
            collection,
            subCategory,
            subcategoryPath,
            categoryPath
          )
        }
      }
    }

    for (const collection of FIXTURE_CONTENT_MODEL.collections) {
      if (!collection.categories || !collection.categories.length) {
        continue
      }

      for (const category of collection.categories) {
        await processCategoryPages(collection, category, category.slug)
      }
    }
  })

test("E2E Magazine - Category Pages / Verify category facet browse pages", async t => {
    const testBrowsePage = async (collection, category, categoryPath, usedFacets) => {
      if (category.isDefaultCategory || !usedFacets.size) {
        return
      }

      const facetBrowsePath = join(
        rootDirectory,
        exportDirectory,
        collection.slug,
        categoryPath,
        FACET_BROWSE_PATH,
        'index.html'
      )

      try {
        const facetBrowseHtml = await readFile(
          facetBrowsePath,
          { encoding: 'utf-8' }
        )

        const $ = load(facetBrowseHtml)
        const allLinks = $('a').toArray()

        const allUsedFacetsListed = Array.from(usedFacets).every(facet => {
          const facetPageHref = `/${collection.slug}/${categoryPath}/${FACET_BROWSE_PATH}/${facet}`
          return allLinks.some(link => {
            const linkText = $(link).text()
            const linkHref = $(link).attr('href')
            return linkText === facet && linkHref === facetPageHref
          })
        })

        t.truthy(
          allUsedFacetsListed,
          `${collection.slug}/${categoryPath}/by lists all used facets`
        )

        const facetCountsCorrect = Array.from(usedFacets).every(facet => {
          const facetPageHref = `/${collection.slug}/${categoryPath}/${FACET_BROWSE_PATH}/${facet}`
          const facetCount = allLinks.filter(link => {
            const linkText = $(link).text()
            const linkHref = $(link).attr('href')
            return linkText === facet && linkHref === facetPageHref
          }).length
          return facetCount === 1
        })

        t.truthy(
          facetCountsCorrect,
          `${collection.slug}/${categoryPath}/by lists each facet exactly once`
        )
      } catch (err) {
        t.fail(
          `${collection.slug}/${categoryPath}/by page: ${err.message}`
        )
      }
    }

    for (const collection of FIXTURE_CONTENT_MODEL.collections) {
      if (!collection.categories || !collection.categories.length) {
        continue
      }

      for (const category of collection.categories) {
        await processCategoryFacets(collection, category, testBrowsePage)
      }
    }
  })

test("E2E Magazine - Category Pages / Verify category facetName pages", async t => {
    const testFacetNamePage = async (collection, category, categoryPath, usedFacets) => {
      if (category.isDefaultCategory || !usedFacets.size) {
        return
      }

      for (const facetName of usedFacets) {
        const facetNamePath = join(
          rootDirectory,
          exportDirectory,
          collection.slug,
          categoryPath,
          FACET_BROWSE_PATH,
          facetName,
          'index.html'
        )

        try {
          const facetNameHtml = await readFile(
            facetNamePath,
            { encoding: 'utf-8' }
          )

          const $ = load(facetNameHtml)
          const allLinks = $('a').toArray()

          const expectedFacetValues = getExpectedFacetValues(
            facetName,
            category.categories,
            category.posts
          )

          const allValuesPresent = Array.from(expectedFacetValues).every(
            expectedValue => {
              const facetValueSlug = getFacetValueSlug(expectedValue)
              return allLinks.some(link => {
                const linkHref = $(link).attr('href')
                return linkHref === facetValueSlug
              })
            }
          )

          t.truthy(
            allValuesPresent,
            `${collection.slug}/${categoryPath}/by/${facetName} lists all expected facet values`
          )

          const facetValuesAreUnique = Array.from(expectedFacetValues).every(
            expectedValue => {
              const facetValueSlug = getFacetValueSlug(expectedValue)
              const valueCount = allLinks.filter(link => {
                const linkHref = $(link).attr('href')
                return linkHref === facetValueSlug
              }).length
              return valueCount === 1
            }
          )

          t.truthy(
            facetValuesAreUnique,
            `${collection.slug}/${categoryPath}/by/${facetName} lists each facet value exactly once`
          )
        } catch (err) {
          t.fail(
            `${collection.slug}/${categoryPath}/by/${facetName} page: ${err.message}`
          )
        }
      }
    }

    for (const collection of FIXTURE_CONTENT_MODEL.collections) {
      if (!collection.categories || !collection.categories.length) {
        continue
      }

      for (const category of collection.categories) {
        await processCategoryFacets(collection, category, testFacetNamePage)
      }
    }
  })

test("E2E Magazine - Category Pages / Verify category facetValue pages", async t => {
    const testFacetValuePage = async (collection, category, categoryPath, usedFacets) => {
      if (category.isDefaultCategory || !usedFacets.size) {
        return
      }

      const categoryPosts = flattenCategoryPosts(category)

      for (const facetName of usedFacets) {
        const expectedFacetValues = getExpectedFacetValues(
          facetName,
          category.categories,
          category.posts
        )

        for (const facetValue of expectedFacetValues) {
          const facetValueSlug = getFacetValueSlug(facetValue)
          const facetValueTitle = getFacetValueTitle(facetValue)

          const facetValuePath = join(
            rootDirectory,
            exportDirectory,
            collection.slug,
            categoryPath,
            FACET_BROWSE_PATH,
            facetName,
            facetValueSlug,
            'index.html'
          )

          try {
            const facetValueHtml = await readFile(
              facetValuePath,
              { encoding: 'utf-8' }
            )

            const $ = load(facetValueHtml)
            const allLinks = $('a').toArray()

            const postsWithFacetValue = categoryPosts.filter(post => {
              if (!post.hasOwnProperty(facetName)) {
                return false
              }

              const value = post[facetName]
              if (Array.isArray(value)) {
                return value.some(v => {
                  const vTitle = getFacetValueTitle(v)
                  return vTitle === facetValueTitle
                })
              } else {
                const vTitle = getFacetValueTitle(value)
                return vTitle === facetValueTitle
              }
            })

            const allPostsPresent = postsWithFacetValue.every(post => {
              return allLinks.some(link => {
                const linkText = $(link).text()
                const linkHref = $(link).attr('href')
                return linkText === post.title && linkHref === post.permalink
              })
            })

            t.truthy(
              allPostsPresent,
              `${collection.slug}/${categoryPath}/by/${facetName}/${facetValueSlug} lists all posts with this facet value`
            )

            const allPostsHaveValidLinks = postsWithFacetValue.every(post => {
              return allLinks.some(link => {
                const linkText = $(link).text()
                const linkHref = $(link).attr('href')
                return linkText === post.title && linkHref === post.permalink
              })
            })

            t.truthy(
              allPostsHaveValidLinks,
              `${collection.slug}/${categoryPath}/by/${facetName}/${facetValueSlug} posts have correct links`
            )
          } catch (err) {
            t.fail(
              `${collection.slug}/${categoryPath}/by/${facetName}/${facetValueSlug} page: ${err.message}`
            )
          }
        }
      }
    }

    for (const collection of FIXTURE_CONTENT_MODEL.collections) {
      if (!collection.categories || !collection.categories.length) {
        continue
      }

      for (const category of collection.categories) {
        await processCategoryFacets(collection, category, testFacetValuePage)
      }
    }
  })

test("E2E Magazine - Category Pages / Verify no category facet pages for categories with zero used facets", async t => {
    let checkedCategory = false
    const testNoFacetPages = async (collection, category, categoryPath, usedFacets) => {
      if (usedFacets.size) {
        return
      }

      checkedCategory = true
      const facetBrowseDir = join(
        rootDirectory,
        exportDirectory,
        collection.slug,
        categoryPath,
        FACET_BROWSE_PATH
      )

      try {
        await stat(facetBrowseDir)
        t.fail(
          `${collection.slug}/${categoryPath}/by directory should not exist when no facets are used`
        )
      } catch (err) {
        if (err.code === 'ENOENT') {
          t.truthy(
            true,
            `${collection.slug}/${categoryPath}/by directory does not exist when no facets are used`
          )
        } else {
          t.fail(
            `${collection.slug}/${categoryPath}/by check failed: ${err.message}`
          )
        }
      }
    }

    for (const collection of FIXTURE_CONTENT_MODEL.collections) {
      if (!collection.categories || !collection.categories.length) {
        continue
      }

      for (const category of collection.categories) {
        await processCategoryFacets(collection, category, testNoFacetPages)
      }
    }

    if (!checkedCategory) {
      t.pass('all categories use at least one facet')
    }
  })
