import type { Product } from './types.ts'
import { isFashion, wornIn } from './wardrobe.ts'
import { session } from './session.ts'
import { filterKey, gridPhoto, esc } from './catalog.ts'
import { $, byName } from './controls.ts'
import { attrText } from './playground.ts'
import { cardHeading, cardDetails } from './cards.ts'
import { edit } from './editor.ts'
import { entry } from './sampling.ts'
import { families, colourFamily } from '../../engines/colour.ts'
import { stockLabel, stockFields } from './stock.ts'

export function inCollection(p: Product) {
  return !p.archivedAt && isFashion(p) === session.fashion
}

export function drawArchive() {
  const query = filterKey($('archiveQuery').value)
  const archived = session.items
    .filter(
      (p) =>
        p.archivedAt &&
        [p.brand, p.series, p.name, p.kind, p.format, p.colourLabel, p.detail]
          .join(' ')
          .toLowerCase()
          .includes(query),
    )
    .sort((a, b) => b.archivedAt! - a.archivedAt!)
  const list = $('archiveList')
  list.innerHTML =
    archived
      .map((p, i) => {
        const src = p.cover || p.openPhoto
        const image = src ? '<img loading=lazy alt="" src="' + attrText(gridPhoto(src)) + '">' : ''
        const date = new Date(p.archivedAt!).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
        return (
          '<button type=button data-archived="' +
          i +
          '" aria-haspopup=dialog>' +
          image +
          '<div class=archiveInfo>' +
          cardHeading(p) +
          cardDetails(p, []) +
          '<small>Archived ' +
          date +
          '</small></div></button>'
        )
      })
      .join('') ||
    '<p>' +
      (query
        ? 'No matching archived products.'
        : 'No used up products. To archive one, open a product, tick Used up and save.') +
      '</p>'
  list.onclick = (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-archived]')
    if (button) edit(archived[Number(button.dataset.archived)])
  }
}

export function openArchive() {
  $('archiveQuery').value = ''
  drawArchive()
  $('usedArchive').showModal()
  $('archiveList').scrollTop = 0
}

function collectionOverview(list: Product[]) {
  const unit = session.fashion ? 'items' : 'products'
  if (!list.length) return '<p>No ' + unit + ' in this collection yet.</p>'
  const shades = list.flatMap((p) => p.shades)
  function group<T>(rows: T[], field: (row: T) => string | undefined) {
    const groups = new Map()
    for (const row of rows) {
      const label = field(row)?.trim() || 'Unspecified',
        key = filterKey(label)
      if (!groups.has(key)) groups.set(key, { label, count: 0, shades: 0 })
      const entry = groups.get(key)
      entry.count++
      entry.shades += (row as Product).shades?.length || 0
    }
    return [...groups.values()].sort((a, b) => b.count - a.count || byName(a.label, b.label))
  }
  const categories = group(list, (p) => p.kind)
  const brands = group(
    list.filter((p) => filterKey(p.brand)),
    (p) => p.brand,
  )
  function chart(
    title: string,
    groups: { label: string; count: number; shades: number }[],
    total: number,
    kind = '',
  ) {
    if (!groups.length) return ''
    const rows = groups.map(({ label, count, shades }) => {
      const paint =
        kind === 'family'
          ? families[label as keyof typeof families]
          : 'linear-gradient(90deg,#b16e77,#dfaa8e)'
      const extra =
        kind === 'category' && !session.fashion
          ? ' <small>· ' + shades + ' shade' + (shades === 1 ? '' : 's') + '</small>'
          : ''
      return (
        '<div class=statRow><span>' +
        esc(label) +
        '</span><span><b>' +
        count +
        '</b>' +
        extra +
        '</span><i aria-hidden=true style="--share:' +
        (100 * count) / total +
        '%;--paint:' +
        paint +
        '"></i></div>'
      )
    })
    const limit = kind ? rows.length : 6
    return (
      '<section><h3>' +
      title +
      '</h3>' +
      rows.slice(0, limit).join('') +
      (rows.length > limit
        ? '<details><summary>Show ' +
          (rows.length - limit) +
          ' more</summary>' +
          rows.slice(limit).join('') +
          '</details>'
        : '') +
      '</section>'
    )
  }
  const extras = stockLabel(
    Object.fromEntries(
      stockFields.map((key) => [key, list.reduce((sum, p) => sum + Number(p[key] || 0), 0)]),
    ),
  )
  const metrics = [
    [list.length, unit],
    session.fashion ? [categories.length, 'categories'] : [shades.length, 'shades'],
    [brands.length, 'brands'],
  ]
  const breakdown = session.fashion
    ? chart(
        'Item types',
        group(list, (p) => p.format),
        list.length,
      ) +
      chart(
        'Seasons',
        group(list.flatMap(wornIn), (v) => v),
        list.length,
      ) +
      chart(
        'Sets · pieces',
        group(
          list.filter((p) => p.setId),
          (p) => p.setName,
        ),
        list.length,
      )
    : chart(
        'Colour families · shades',
        group(shades, (s) => colourFamily(s.c)),
        shades.length,
        'family',
      ) +
      chart(
        'Finishes · shades',
        group(shades, (s) => s.f),
        shades.length,
      )
  return (
    '<p>Entire collection · filters excluded</p><div class=overviewMetrics>' +
    metrics
      .map(
        ([n, label]) =>
          '<div><b>' +
          n +
          '</b>' +
          (n === 1 ? (label === 'categories' ? 'category' : String(label).slice(0, -1)) : label) +
          '</div>',
      )
      .join('') +
    '</div>' +
    (extras ? '<p class=stockTotal>Extra stock · ' + extras + '</p>' : '') +
    chart('Categories · ' + unit, categories, list.length, 'category') +
    '<div class=overviewGrid>' +
    breakdown +
    chart('Brands · ' + unit, brands, list.length) +
    chart(
      'Storage · ' + unit,
      group(list, (p) => p.place),
      list.length,
    ) +
    '</div>'
  )
}
export function bindSummary() {
  $('archiveQuery').oninput = drawArchive

  $('collectionStats').onclick = () => {
    $('overviewTitle').textContent = session.fashion ? 'Wardrobe summary' : 'Beauty summary'
    $('overviewBody').innerHTML = collectionOverview(session.items.filter(inCollection))
    $('summaryArchive').hidden = session.fashion
    $('summaryArchive').onclick = () => {
      $('overview').close()
      openArchive()
    }
    $('overview').showModal()
    $('overviewBody').scrollTop = 0
  }
}
