import type { DesktopIcon } from '../../../types'
import { HIDDEN_ENTRY } from '../../../lib/hiddenIcons'
import { publicValue } from '../runtime/privacy'
import { ensure } from '../plans/journal'

export function safeLabel(value: string) {
  // Rejecting C0 control characters is the point of this guard.
  return typeof value === 'string' &&
    publicValue(value, []) &&
    // eslint-disable-next-line no-control-regex
    !/[\\/?#\u0000-\u001f]|(?:token|key|password)=/iu.test(value)
    ? value.slice(0, 100)
    : '…'
}
export function visible(icon: DesktopIcon) {
  return (
    icon.id !== HIDDEN_ENTRY &&
    safeLabel(icon.id) === icon.id &&
    !['hiddenEntry', 'hidden', 'isHidden', 'private', 'protected'].some(k => Reflect.get(icon, k))
  )
}
export function safeObject(value: unknown) {
  ensure(publicValue(value, [HIDDEN_ENTRY]), 'protected')
  return value
}
