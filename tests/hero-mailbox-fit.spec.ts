import { test, expect } from '@playwright/test'

const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '375x812', width: 375, height: 812 },
] as const

for (const viewport of viewports) {
  for (const theme of ['dark', 'light'] as const) {
    test(`${viewport.name} ${theme} mailbox card fit`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto('/')
      await page.evaluate((nextTheme) => {
        document.documentElement.dataset.theme = nextTheme
        localStorage.setItem('inboxta-theme', nextTheme)
      }, theme)
      await page.waitForTimeout(5200)

      const results = await page.locator('.hm-card').evaluateAll((cards) => cards.map((card) => {
        const box = card.getBoundingClientRect()
        const subject = card.querySelector('.hm-subject') as HTMLElement
        const inside = Array.from(card.querySelectorAll('*')).every((child) => {
          const rect = child.getBoundingClientRect()
          return rect.left >= box.left - 6 && rect.right <= box.right + 6 &&
            rect.top >= box.top - 6 && rect.bottom <= box.bottom + 6
        })
        return {
          inside,
          overflowX: (card as HTMLElement).scrollWidth <= (card as HTMLElement).clientWidth,
          overflowY: (card as HTMLElement).scrollHeight <= (card as HTMLElement).clientHeight,
          subjectFit: subject.scrollHeight <= subject.clientHeight,
          box: `${box.width.toFixed(0)}x${box.height.toFixed(0)}`,
        }
      }))

      const navBox = await page.locator('.nav').boundingBox()
      const cardBoxes = await page.locator('.hm-card').evaluateAll((cards) => cards.map((card) => {
        const rect = card.getBoundingClientRect()
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
      }))
      for (const card of cardBoxes) {
        const navBottom = (navBox?.y ?? 16) + (navBox?.height ?? 64)
        expect(card.top).toBeGreaterThanOrEqual(navBottom + 16)
      }
      for (let i = 0; i < cardBoxes.length; i++) {
        for (let j = i + 1; j < cardBoxes.length; j++) {
          const a = cardBoxes[i]
          const b = cardBoxes[j]
          expect(!(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)).toBeTruthy()
        }
      }
      for (const result of results) {
        expect(result.inside).toBeTruthy()
        expect(result.overflowX).toBeTruthy()
        expect(result.overflowY).toBeTruthy()
        expect(result.subjectFit).toBeTruthy()
      }

      console.log(`FIT ${viewport.name} ${theme} | ${results.map((result) => result.box).join(' ')}`)
    })
  }
}
