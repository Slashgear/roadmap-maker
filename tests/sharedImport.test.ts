import { describe, expect, test } from 'bun:test'
import type { Roadmap } from '../client/src/types'
import { addSharedRoadmap } from '../client/src/lib/sharedImport'

function makeRoadmap(overrides: Partial<Roadmap> = {}): Roadmap {
  return {
    id: 'r1',
    slug: 'plan',
    title: 'Plan',
    subtitle: null,
    startDate: '2027-01-01',
    endDate: '2027-06-30',
    sections: [
      {
        id: 's1',
        roadmapId: 'r1',
        label: 'Design',
        color: 'blue',
        position: 0,
        tasks: [
          {
            id: 't1',
            sectionId: 's1',
            label: 'Mockups',
            startDate: '2027-01-10',
            endDate: '2027-02-10',
            status: 'pending',
            type: 'bar',
            position: 0,
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe('addSharedRoadmap', () => {
  test('adds the roadmap unchanged when nothing conflicts', () => {
    const other = makeRoadmap({ id: 'r0', slug: 'other', title: 'Other' })
    const shared = makeRoadmap()
    const result = addSharedRoadmap([other], shared)
    expect(result.roadmaps).toEqual([other, shared])
    expect(result.active).toBe(shared)
  })

  test('keeps the local roadmap and adds a copy when the slug is taken', () => {
    const local = makeRoadmap({ id: 'local', subtitle: 'My work' })
    const result = addSharedRoadmap([local], makeRoadmap())
    expect(result.roadmaps).toHaveLength(2)
    expect(result.roadmaps[0]).toBe(local)
    expect(result.active).toMatchObject({ slug: 'plan-shared', title: 'Plan (shared copy)' })
    expect(result.active.sections[0].roadmapId).toBe(result.active.id)
  })

  test('gives the copy a new id when only the id is taken', () => {
    const renamed = makeRoadmap({ slug: 'renamed', title: 'Renamed' })
    const result = addSharedRoadmap([renamed], makeRoadmap())
    expect(result.roadmaps[0]).toBe(renamed)
    expect(result.active.id).not.toBe(renamed.id)
  })

  test('opens the existing roadmap when the content is the same', () => {
    const local = makeRoadmap()
    // Same task with its keys in another order, as the app stores the tasks it creates
    const { position, ...task } = local.sections[0].tasks[0]
    local.sections[0].tasks[0] = { position, ...task }
    const list = [local]
    const result = addSharedRoadmap(list, makeRoadmap())
    expect(result.roadmaps).toBe(list)
    expect(result.active).toBe(local)
  })

  test('does not add a second copy when the same link is opened again', () => {
    const local = makeRoadmap({ subtitle: 'My work' })
    const first = addSharedRoadmap([local], makeRoadmap())
    const second = addSharedRoadmap(first.roadmaps, makeRoadmap())
    expect(second.roadmaps).toBe(first.roadmaps)
    expect(second.active).toBe(first.active)
  })

  test('numbers the copies when another version is shared', () => {
    const local = makeRoadmap({ subtitle: 'My work' })
    const first = addSharedRoadmap([local], makeRoadmap())
    const second = addSharedRoadmap(first.roadmaps, makeRoadmap({ subtitle: 'v2' }))
    expect(second.roadmaps).toHaveLength(3)
    expect(second.active).toMatchObject({ slug: 'plan-shared-2', title: 'Plan (shared copy 2)' })
  })
})
