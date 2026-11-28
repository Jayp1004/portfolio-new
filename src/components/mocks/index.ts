import type { ComponentType } from 'react'
import type { MockKind } from '../../content/site'
import { FaqMock } from './FaqMock'
import { HrmsMock } from './HrmsMock'
import { InterviewMock } from './InterviewMock'

/** Each product mock and the label on its figure's tab, used by the home page and the case studies. */
export const MOCKS: Record<MockKind, { tab: string; Mock: ComponentType }> = {
  interview: { tab: 'Interview room', Mock: InterviewMock },
  faq: { tab: 'Help assistant', Mock: FaqMock },
  hrms: { tab: 'Ask AI', Mock: HrmsMock },
}
