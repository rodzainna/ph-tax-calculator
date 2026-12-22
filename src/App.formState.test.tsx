// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { stubRadixDomApis } from '@/test/radixStubs.ts'
import App from './App.tsx'

let restoreDom: () => void
beforeAll(() => {
  restoreDom = stubRadixDomApis()
})
afterAll(() => restoreDom())
afterEach(cleanup)

const open = (path = '/') =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StrictMode>,
  )

const goTo = (name: string) =>
  userEvent.setup().click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name }))
const monthlySalary = () => screen.getByRole('textbox', { name: 'Basic salary per month' }) as HTMLInputElement
const annualSalary = () => screen.getByRole('textbox', { name: 'Basic salary' }) as HTMLInputElement

describe('keeping what was typed while moving between pages', () => {
  it('keeps the Monthly salary after a trip to Annual', async () => {
    open('/')
    await userEvent.setup().type(monthlySalary(), '45000')
    await goTo('Annual')
    await goTo('Monthly')
    expect(monthlySalary().value).toBe('45,000')
  })

  it('keeps the Annual salary after a trip to Monthly', async () => {
    open('/year')
    await userEvent.setup().type(annualSalary(), '30000')
    await goTo('Monthly')
    await goTo('Annual')
    expect(annualSalary().value).toBe('30,000')
  })

  it('keeps both forms through several trips, each with its own values', async () => {
    const user = userEvent.setup()
    open('/')
    await user.type(monthlySalary(), '30000')
    await goTo('Annual')
    await user.type(annualSalary(), '90000')
    await goTo('Monthly')
    await goTo('Annual')
    await goTo('Monthly')
    expect(monthlySalary().value).toBe('30,000')
    await goTo('Annual')
    expect(annualSalary().value).toBe('90,000')
  })

  it('starts blank again when the app is loaded afresh, as on a refresh', async () => {
    open('/')
    await userEvent.setup().type(monthlySalary(), '45000')
    cleanup()
    open('/')
    expect(monthlySalary().value).toBe('')
  })

  it('stores nothing in the browser', async () => {
    open('/')
    await userEvent.setup().type(monthlySalary(), '45000')
    const keys = (storage: Storage) => Array.from({ length: storage.length }, (_, i) => storage.key(i))
    expect(keys(window.sessionStorage)).toEqual([])
    expect(keys(window.localStorage).filter((key) => !/consent|theme/i.test(key ?? ''))).toEqual([])
  })
})
