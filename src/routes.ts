export type View =
  | 'about'
  | 'experience'
  | 'projects'
  | 'favorites'
  | 'writing'
  | 'gpuindex'

const hashViews: Partial<Record<string, View>> = {
  '#/experience': 'experience',
  '#/projects': 'projects',
  '#/projects/gpuindex': 'gpuindex',
  '#/favorites': 'favorites',
  '#/writing': 'writing',
}

export function viewFromHash(hash: string): View {
  return hashViews[hash] ?? 'about'
}
