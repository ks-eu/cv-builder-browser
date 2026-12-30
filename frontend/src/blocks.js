const role = ['title', 'employer', 'location', 'start', 'end', 'summary', 'bullets']
export const fields = {
  summary: ['text'],
  education: ['institution', 'qualification', 'start', 'end', 'summary', 'bullets'],
  work_experience: role,
  projects: ['name', 'stack', 'summary', 'bullets', 'github'],
  volunteering: role,
  publications: ['title', 'date', 'authors', 'journal', 'summary', 'bullets', 'url'],
  certifications: ['name', 'date', 'institution'],
  awards: ['name', 'date', 'institution', 'summary'],
  skills: ['category', 'skills'],
}
export const names = {
  summary: 'Summary',
  education: 'Education',
  work_experience: 'Work Experience',
  projects: 'Projects',
  volunteering: 'Volunteering',
  publications: 'Publications',
  certifications: 'Certifications',
  awards: 'Awards',
  skills: 'Skills',
}
export const lists = { bullets: 'Bullet', stack: 'Technology', authors: 'Author', skills: 'Skill' }
export const dates = ['date', 'start', 'end']
export const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export const title = (block) => block.entry[fields[block.type][0]]

export function validLink(value) {
  return /^https?:\/\//i.test(value) && !/\s/.test(value) && URL.canParse(value)
}

export function entryError(entry) {
  for (const [key, value] of Object.entries(entry)) {
    if (value === null && key === 'end') continue
    if (lists[key]) {
      if (
        !Array.isArray(value) ||
        value.some((item) => typeof item !== 'string' || !item.trim()) ||
        (key !== 'bullets' && !value.length)
      )
        return 'Enter at least one ' + lists[key].toLowerCase() + '.'
    } else if (typeof value !== 'string' || !value.trim()) return 'Complete the required fields.'
    else if (dates.includes(key) && !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value))
      return 'Choose a month and year.'
    else if (['github', 'url'].includes(key) && !validLink(value))
      return 'Enter a full HTTP or HTTPS link.'
  }
  if (entry.end && entry.end < entry.start) return 'End date must be on or after the start date.'
}
