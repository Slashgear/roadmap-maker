import { nanoid } from 'nanoid'
import type { Roadmap } from '../types'

/** Everything the user can see, without ids, slug or title. Independent of key order. */
function visibleContent(r: Roadmap): string {
  return JSON.stringify([
    r.subtitle ?? null,
    r.startDate,
    r.endDate,
    r.sections.map((s) => [
      s.label,
      s.color,
      s.tasks.map((t) => [
        t.label,
        t.startDate,
        t.endDate,
        t.status,
        t.type,
        t.note ?? null,
        t.externalLink ?? null,
      ]),
    ]),
  ])
}

/**
 * Adds a roadmap opened from a share link without ever replacing a local one.
 *
 * - Already stored with the same content: the stored one is opened, the list is returned as is.
 * - Slug or id already taken: added as a renamed copy. Ids matter too, because edits are applied
 *   to every roadmap with the same id.
 * - Otherwise: added unchanged.
 */
export function addSharedRoadmap(
  roadmaps: Roadmap[],
  shared: Roadmap,
): { roadmaps: Roadmap[]; active: Roadmap } {
  const content = visibleContent(shared)
  const existing = roadmaps.find(
    (r) =>
      (r.title === shared.title || r.title.startsWith(`${shared.title} (shared copy`)) &&
      visibleContent(r) === content,
  )
  if (existing) return { roadmaps, active: existing }

  const taken = roadmaps.some((r) => r.slug === shared.slug || r.id === shared.id)
  if (!taken) return { roadmaps: [...roadmaps, shared], active: shared }

  let n = 1
  let slug = `${shared.slug}-shared`
  while (roadmaps.some((r) => r.slug === slug)) slug = `${shared.slug}-shared-${++n}`

  const id = nanoid()
  const copy: Roadmap = {
    ...shared,
    id,
    slug,
    title: `${shared.title} (shared copy${n > 1 ? ` ${n}` : ''})`,
    sections: shared.sections.map((s) => ({ ...s, roadmapId: id })),
  }
  return { roadmaps: [...roadmaps, copy], active: copy }
}
