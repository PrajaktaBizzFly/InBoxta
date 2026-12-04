import { test, expect } from '@playwright/test'

const viewports = [
  { name: '1440', width: 1440, height: 900 },
  { name: '1280', width: 1280, height: 720 },
  { name: '1024', width: 1024, height: 768 },
  { name: '768', width: 768, height: 1024 },
  { name: '375', width: 375, height: 812 },
  { name: '360', width: 360, height: 800 },
] as const
const baselinePageHeights: Record<number, number> = {
  1440: 8257,
  1024: 7306,
  768: 8938,
  375: 10348,
}

test.describe('Compact layout audit', () => {
  for (const viewport of viewports) {
    test(`${viewport.name}px section spacing and card height`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto('/')
      await page.waitForTimeout(600)

      const report = await page.evaluate(() => {
        const targets = Array.from(document.querySelectorAll<HTMLElement>(
          'main > section, .story-section, .final-info-row',
        ))
        const sectionRows: Array<{ name: string; width: number; height: number }> = []
        const cardRows: Array<{ name: string; bottomGap: number }> = []

        for (const section of targets) {
          const sectionRect = section.getBoundingClientRect()
          const content = section.querySelector<HTMLElement>(
            '.story-grid, .plans-grid, .flow-list, .privacy-card, .account-card, .hero-main, .final-info-row',
          )
          const contentRect = content?.getBoundingClientRect() ?? sectionRect
          const visibleNodes = Array.from(section.querySelectorAll<HTMLElement>(
            'h1,h2,h3,p,a,button,article,.ambient-card,.chapter-visual,.chips,.trust-badges',
          )).filter((node) => {
            const rect = node.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0 && getComputedStyle(node).visibility !== 'hidden'
          })
          if (!visibleNodes.length) continue
          const firstRect = visibleNodes[0].getBoundingClientRect()
          const bounds = visibleNodes.reduce((box, node) => {
            const rect = node.getBoundingClientRect()
            return {
              left: Math.min(box.left, rect.left),
              right: Math.max(box.right, rect.right),
              top: Math.min(box.top, rect.top),
              bottom: Math.max(box.bottom, rect.bottom),
            }
          }, {
            left: firstRect.left,
            right: firstRect.right,
            top: firstRect.top,
            bottom: firstRect.bottom,
          })
          const left = Math.max(contentRect.left, bounds.left)
          const right = Math.min(contentRect.right, bounds.right)
          const top = Math.max(contentRect.top, bounds.top)
          const bottom = Math.min(contentRect.bottom, bounds.bottom)
          const cell = 40
          const cols = Math.max(1, Math.ceil((right - left) / cell))
          const rows = Math.max(1, Math.ceil((bottom - top) / cell))
          const occupied = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false))

          for (const node of visibleNodes) {
            const rect = node.getBoundingClientRect()
            const x1 = Math.max(0, Math.floor((rect.left - left) / cell))
            const x2 = Math.min(cols, Math.ceil((rect.right - left) / cell))
            const y1 = Math.max(0, Math.floor((rect.top - top) / cell))
            const y2 = Math.min(rows, Math.ceil((rect.bottom - top) / cell))
            for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) occupied[y][x] = true
          }

          const heights = Array<number>(cols).fill(0)
          let largestWidth = 0
          let largestHeight = 0
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) heights[x] = occupied[y][x] ? 0 : heights[x] + 1
            for (let x = 0; x < cols; x++) {
              let minHeight = Number.POSITIVE_INFINITY
              for (let start = x; start >= 0; start--) {
                minHeight = Math.min(minHeight, heights[start])
                if (!minHeight) break
                const width = (x - start + 1) * cell
                const height = minHeight * cell
                if (width * height > largestWidth * largestHeight) {
                  largestWidth = width
                  largestHeight = height
                }
              }
            }
          }
          sectionRows.push({ name: section.id || section.className, width: largestWidth, height: largestHeight })
        }

        const cards = Array.from(document.querySelectorAll<HTMLElement>(
          '.chapter-card,.flow-step-card,.plan-card,.ambient-card',
        ))
        for (const card of cards) {
          const children = Array.from(card.children) as HTMLElement[]
          if (!children.length) continue
          const cardRect = card.getBoundingClientRect()
          const lastContentBottom = Math.max(...children.map((child) => child.getBoundingClientRect().bottom))
          const padding = Number.parseFloat(getComputedStyle(card).paddingBottom) || 0
          const bottomGap = cardRect.bottom - lastContentBottom - padding - 1
          cardRows.push({ name: card.className, bottomGap: Math.round(bottomGap) })
        }

        return {
          sections: sectionRows,
          cards: cardRows,
          pageHeight: document.documentElement.scrollHeight,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }
      })

      console.table(report.sections.map((section) => ({
        viewport: viewport.name,
        section: section.name,
        largestEmptyRectangle: `${section.width}x${section.height}`,
      })))
      console.table(report.cards.map((card) => ({ viewport: viewport.name, ...card })))
      const beforeHeight = baselinePageHeights[viewport.width]
      console.table([{
        viewport: viewport.name,
        before: beforeHeight ?? 'n/a',
        after: report.pageHeight,
        reduction: beforeHeight ? `${Math.round((1 - report.pageHeight / beforeHeight) * 100)}%` : 'n/a',
      }])

      for (const section of report.sections) {
        expect(section.width > 120 && section.height > 120, `${section.name} has an empty block ${section.width}x${section.height}`).toBeFalsy()
      }
      for (const card of report.cards) {
        expect(card.bottomGap, `${card.name} leaves ${card.bottomGap}px after its final child`).toBeLessThanOrEqual(24)
      }
      expect(report.scrollWidth, `${viewport.name}px has horizontal overflow`).toBeLessThanOrEqual(report.clientWidth)
      expect(report.pageHeight).toBeGreaterThan(0)
      if (viewport.width === 1440) {
        expect(report.pageHeight).toBeLessThanOrEqual(baselinePageHeights[1440] * 0.75)
      }
    })
  }
})
