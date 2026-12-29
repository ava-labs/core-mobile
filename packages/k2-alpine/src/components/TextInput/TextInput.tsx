import { SxProp } from 'dripsy'
import React, { forwardRef, useImperativeHandle, useRef } from 'react'
import {
  AppState,
  TextInput as _TextInput,
  TextInputProps as _TextInputProps,
  TextStyle
} from 'react-native'
import { View } from '../../components/Primitives'
import { useTheme } from '../../hooks'

interface TextInputProps extends _TextInputProps {
  rightIcon?: React.ReactNode
  leftIcon?: React.ReactNode
  containerSx?: SxProp
  textInputSx?: TextStyle
}

export type TextInputRef = {
  focus: () => void
  blur: () => void
  clear: () => void
}

export const TextInput = forwardRef<TextInputRef, TextInputProps>(
  (
    {
      testID,
      value,
      placeholder,
      autoFocus,
      textAlign,
      onChangeText,
      onBlur,
      onSubmitEditing,
      submitBehavior,
      autoCorrect,
      editable,
      rightIcon,
      leftIcon,
      maxLength,
      keyboardType,
      numberOfLines,
      containerSx,
      textInputSx
    }: TextInputProps,
    ref
  ): JSX.Element => {
    const {
      theme: { colors }
    } = useTheme()

    const inputRef = useRef<_TextInput>(null)

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
      clear: () => inputRef.current?.clear()
    }))

    // Leaving the app closes the keyboard, but the user is not done with the
    // field, so don't let it submit or refocus
    const handleBlur: _TextInputProps['onBlur'] = event => {
      if (AppState.currentState === 'active') onBlur?.(event)
    }

    return (
      <View
        sx={{
          paddingHorizontal: 16,
          backgroundColor: colors.$surfaceSecondary,
          borderRadius: 12,
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 10,
          ...containerSx
        }}>
        <View
          sx={{
            flex: 1,
            gap: 10,
            flexDirection: 'row',
            alignItems: 'center'
          }}>
          {leftIcon}
          <View sx={{ flex: 1 }}>
            <_TextInput
              allowFontScaling={false}
              textAlign={textAlign}
              ref={inputRef}
              onBlur={handleBlur}
              keyboardType={keyboardType}
              onSubmitEditing={onSubmitEditing}
              submitBehavior={submitBehavior}
              autoCorrect={autoCorrect}
              testID={testID}
              autoFocus={autoFocus}
              style={{
                fontFamily: 'Inter-Regular',
                fontSize: 16,
                color: colors.$textPrimary,
                ...textInputSx
              }}
              numberOfLines={numberOfLines}
              value={value}
              onChangeText={onChangeText}
              placeholder={placeholder}
              selectionColor={colors.$textPrimary}
              maxLength={maxLength}
              editable={editable}
            />
          </View>
        </View>
        <View sx={{ alignSelf: 'center' }}>{rightIcon}</View>
      </View>
    )
  }
)
