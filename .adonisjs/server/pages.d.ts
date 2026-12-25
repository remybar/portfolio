import '@adonisjs/inertia/types'

import type React from 'react'
import type { Prettify } from '@adonisjs/core/types/common'

type ExtractProps<T> =
  T extends React.FC<infer Props>
    ? Prettify<Omit<Props, 'children'>>
    : T extends React.Component<infer Props>
      ? Prettify<Omit<Props, 'children'>>
      : never

declare module '@adonisjs/inertia/types' {
  export interface InertiaPages {
    'account': ExtractProps<(typeof import('../../inertia/pages/account.tsx'))['default']>
    'gallery': ExtractProps<(typeof import('../../inertia/pages/gallery.tsx'))['default']>
    'login': ExtractProps<(typeof import('../../inertia/pages/login.tsx'))['default']>
    'status': ExtractProps<(typeof import('../../inertia/pages/status.tsx'))['default']>
  }
}
