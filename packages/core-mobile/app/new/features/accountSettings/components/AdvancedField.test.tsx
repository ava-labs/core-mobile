import React from 'react'
import { AppState, TextInput } from 'react-native'
import { act, create, ReactTestRenderer } from 'react-test-renderer'
import { K2AlpineThemeProvider, showAlert } from '@avalabs/k2-alpine'
import { AdvancedField } from './AdvancedField'

// k2-alpine has its own copy of React in node_modules, and hooks need a single one
jest.mock('../../../../../../k2-alpine/node_modules/react', () =>
  jest.requireActual('react')
)
jest.mock('@avalabs/k2-alpine', () => ({
  ...jest.requireActual('@avalabs/k2-alpine'),
  Icons: { Custom: { AddCircle: 'Icon', DoNotDisturbOn: 'Icon' } },
  showAlert: jest.fn()
}))
jest.mock('react-redux', () => ({ useSelector: () => false }))
jest.mock('store/settings/advanced', () => ({
  selectIsDeveloperMode: jest.fn()
}))
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn() }) }))
jest.mock('common/utils/clipboard', () => ({ copyToClipboard: jest.fn() }))
jest.mock('./ContactAddressMenu', () => ({ ContactAddressMenu: 'Menu' }))

describe('AdvancedField', () => {
  const originalState = AppState.currentState
  const onUpdate = jest.fn()
  let field: ReactTestRenderer

  const input = (): ReturnType<ReactTestRenderer['root']['findByType']> =>
    field.root.findByType(TextInput)

  const blur = (appState: typeof AppState.currentState): void => {
    AppState.currentState = appState
    act(() => input().props.onBlur({}))
  }

  beforeEach(() => {
    jest.clearAllMocks()
    act(() => {
      field = create(
        <K2AlpineThemeProvider colorScheme="light">
          <AdvancedField
            id="evm"
            title="Avalanche C-Chain"
            type="address"
            emptyText="Add address"
            placeholder="Type in or paste address"
            onUpdate={onUpdate}
          />
        </K2AlpineThemeProvider>
      )
    })
    act(() => input().props.onChangeText('0x123'))
  })

  afterEach(() => {
    AppState.currentState = originalState
  })

  it.each(['inactive', 'background'] as const)(
    'keeps what was typed when the app becomes %s',
    appState => {
      blur(appState)

      expect(showAlert).not.toHaveBeenCalled()
      expect(onUpdate).not.toHaveBeenCalled()
      expect(input().props.value).toBe('0x123')
    }
  )

  it('still validates when the field loses the focus inside the app', () => {
    blur('active')

    expect(showAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Invalid address' })
    )
  })
})
