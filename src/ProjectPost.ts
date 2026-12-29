import { createElement } from 'react'
import Markdown from 'react-markdown'

type ProjectPostProps = {
  source: string
  label: string
}

// A long-form write-up of one Side Work project, rendered from markdown.
export default function ProjectPost({ source, label }: ProjectPostProps) {
  return createElement(
    'article',
    { className: 'about-copy post-view', 'aria-label': label },
    createElement(Markdown, null, source),
    createElement(
      'a',
      { className: 'writing-back', href: '/#/projects' },
      'Back to Side Work',
    ),
  )
}
